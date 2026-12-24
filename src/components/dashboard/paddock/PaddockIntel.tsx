'use client'

import useSWR from 'swr'
import { Newspaper, ArrowUpRight } from 'lucide-react'
import { usePitWallStore } from '@/lib/store'
import { DRIVERS, TEAMS } from '@/lib/teams'
import { Reveal, RevealItem } from '@/components/motion/reveal'

import { fetchJson } from '@/lib/api-client'

interface NewsItem { title: string; link: string; date: string; summary: string; image: string | null }
export interface NewsResponse { items: NewsItem[]; source: string }

function timeAgo(dateStr: string): string {
  const t = new Date(dateStr).getTime()
  if (isNaN(t)) return ''
  const mins = Math.floor((Date.now() - t) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

type NewsCardProps = {
  item: NewsItem
  source: string
  accentColour: string
  mine: boolean
  featured?: boolean
  className?: string
}

function NewsCard({ item, source, accentColour, mine, featured, className }: NewsCardProps) {
  return (
    <a
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      className={`photo-ink group relative overflow-hidden rounded-2xl no-underline flex flex-col justify-end ${className ?? ''}`}
      style={{
        boxShadow: mine ? `0 0 0 2px ${accentColour}, 0 0 28px ${accentColour}44` : undefined,
      }}
    >
      {/* Image / gradient fallback */}
      {item.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(135deg, ${accentColour}33, rgba(20,20,20,0.9))` }}
        >
          <Newspaper size={36} className="absolute top-5 right-5 text-ink-muted" />
        </div>
      )}

      {/* Legibility scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent" />
      <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />

      {/* Content */}
      <div className={`relative z-[1] ${featured ? 'p-7 md:p-9' : 'p-5'}`}>
        <div className="flex items-center gap-2.5 mb-2.5 flex-wrap">
          <span
            className="text-[11px] font-bold tracking-widest uppercase font-cb px-2.5 py-1 rounded"
            style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
          >
            {source.replace('.com', '')}
          </span>
          <span className="text-xs text-ink-muted font-cb tracking-wide">{timeAgo(item.date)}</span>
          {mine && (
            <span className="text-xs font-bold tracking-wider uppercase text-accent">★ Your driver</span>
          )}
        </div>

        <h3
          className={`font-bold text-white leading-tight ${
            featured ? 'text-2xl md:text-4xl' : 'text-base md:text-lg line-clamp-3'
          }`}
        >
          {item.title}
          {featured && (
            <ArrowUpRight size={26} className="inline-block ml-1.5 -mt-1 text-ink-muted group-hover:text-accent transition-colors" />
          )}
        </h3>

        {featured && item.summary && (
          <p className="text-base text-ink-secondary mt-3 line-clamp-2 max-w-2xl">{item.summary}</p>
        )}
      </div>
    </a>
  )
}

export default function PaddockIntel() {
  const { accentColour, driverCode } = usePitWallStore()
  const { data, isLoading, error, isValidating, mutate } = useSWR('/api/intel', fetchJson<NewsResponse>, { refreshInterval: 600000 })

  const items = (data?.items ?? []).slice(0, 9)
  const source: string = data?.source ?? 'Motorsport.com'

  const myInfo = DRIVERS.find(d => d.code === driverCode)
  const myTeam = myInfo ? TEAMS[myInfo.teamId] : null
  const mentionsMe = (text: string) => {
    if (!myInfo) return false
    const hay = text.toLowerCase()
    return (
      hay.includes(myInfo.lastName.toLowerCase()) ||
      (!!myTeam && hay.includes(myTeam.shortName.toLowerCase()))
    )
  }

  // Sizes that create an editorial rhythm across the bento grid.
  // index → extra column/row spans (desktop only); 0 is the featured hero.
  const span = (i: number): string => {
    if (i === 0) return 'md:col-span-2 md:row-span-2'
    if (i === 3) return 'lg:col-span-2'
    if (i === 6) return 'md:col-span-2'
    return ''
  }

  return (
    <Reveal className="space-y-5">
      {/* Section label */}
      <RevealItem>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-accent" />
            <span className="text-sm tracking-widest uppercase text-ink-muted font-cb">
              Paddock Intel
            </span>
          </div>
          <span className="text-xs tracking-[0.2em] uppercase text-ink-muted font-cb">
            Headlines from {source}
          </span>
        </div>
      </RevealItem>
      {error && <p role="status" className="text-sm text-ink-muted flex flex-wrap items-center gap-3">News updates are temporarily unavailable. <button type="button" onClick={() => void mutate()} disabled={isValidating} className="text-accent underline underline-offset-4 disabled:opacity-60">{isValidating ? 'Retrying…' : 'Retry news'}</button></p>}

      {isLoading ? (
        <RevealItem className="glass rounded-2xl p-12 text-center text-ink-muted font-cb">
          Pulling the latest from {source}…
        </RevealItem>
      ) : items.length === 0 ? (
        <RevealItem className="glass rounded-2xl p-12 text-center text-ink-muted font-cb">
          {error ? 'Waiting for the news feed.' : 'No headlines available right now.'}
        </RevealItem>
      ) : (
        <RevealItem>
          <div className="grid grid-cols-1 md:grid-cols-3 auto-rows-[12rem] md:auto-rows-[13rem] gap-4">
            {items.map((it, i) => (
              <NewsCard
                key={i}
                item={it}
                source={source}
                accentColour={accentColour}
                mine={mentionsMe(`${it.title} ${it.summary}`)}
                featured={i === 0}
                className={span(i)}
              />
            ))}
          </div>
        </RevealItem>
      )}
    </Reveal>
  )
}
