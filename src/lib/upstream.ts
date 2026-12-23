import { NextResponse } from 'next/server'
import { parseSeason } from './season'
import { readBoundedText } from './bounded-response'

export const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1'
export const OPENF1_BASE = 'https://api.openf1.org/v1'

export function publicData<T>(body: T) {
  return NextResponse.json(body, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } })
}

export async function upstreamJson<T>(url: string, revalidate = 600): Promise<T> {
  const target = new URL(url)
  if (target.protocol !== 'https:' || target.username || target.password || target.port || !['api.jolpi.ca', 'api.openf1.org'].includes(target.hostname)) {
    throw new Error('Invalid upstream host')
  }
  const response = await fetch(target.href, { next: { revalidate }, signal: AbortSignal.timeout(10_000), redirect: 'error' })
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('Upstream request failed')
  return JSON.parse(await readBoundedText(response, 4 * 1024 * 1024)) as T
}

export function seasonRoute<T>(handler: (season: number, request: Request) => Promise<T>) {
  return async (request: Request) => {
    const season = parseSeason(new URL(request.url).searchParams.get('season'))
    if (season === null) return NextResponse.json({ error: 'Invalid season' }, { status: 400 })
    try {
      return publicData(await handler(season, request))
    } catch {
      return NextResponse.json({ error: 'Race data temporarily unavailable' }, { status: 502 })
    }
  }
}
