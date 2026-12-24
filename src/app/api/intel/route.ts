import { NextResponse } from 'next/server'
import { safeNewsUrl } from '@/lib/safe-url'
import { readBoundedText } from '@/lib/bounded-response'

// Motorsport.com Formula 1 news feed (open RSS, no key).
const FEED = 'https://www.motorsport.com/rss/f1/news/'

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '') // strip any inline HTML (e.g. <img> in description)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))
  return m ? m[1] : null
}

export async function GET() {
  try {
    const res = await fetch(FEED, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PitWall/1.0)' },
      next: { revalidate: 600 }, // 10 min
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    })
    if (!res.ok) throw new Error('News feed unavailable')

    const xml = await readBoundedText(res, 2 * 1024 * 1024)
    if (!/<rss[\s>]/i.test(xml) || !/<channel[\s>]/i.test(xml)) throw new Error('Invalid news feed')
    const blocks = xml
      .split(/<item[\s>]/i)
      .slice(1)
      .map(b => b.split(/<\/item>/i)[0])

    const items = blocks
      .slice(0, 12)
      .map(b => {
        const enc = b.match(/<enclosure[^>]*url="([^"]+)"/i)
        const media = b.match(/<media:(?:content|thumbnail)[^>]*url="([^"]+)"/i)
        return {
          title: decode(tag(b, 'title') ?? ''),
          link: safeNewsUrl(decode(tag(b, 'link') ?? '')),
          date: decode(tag(b, 'pubDate') ?? ''),
          summary: decode(tag(b, 'description') ?? '').slice(0, 220),
          image: safeNewsUrl(decode(enc?.[1] ?? media?.[1] ?? ''), true),
        }
      })
      .filter(i => i.title && i.link)

    return NextResponse.json({ items, source: 'Motorsport.com' }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } })
  } catch {
    return NextResponse.json({ error: 'News feed temporarily unavailable' }, { status: 502 })
  }
}
