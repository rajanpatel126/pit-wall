'use client'

import useSWR from 'swr'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { Reveal, RevealItem } from '@/components/motion/reveal'

import { fetchJson } from '@/lib/api-client'
import { useSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { ScheduleResponse } from '@/types/jolpica'
import { raceDayPassed, formatRaceDate } from '@/lib/race-time'
import CalendarExport from './CalendarExport'
import { useWeekendSelection } from '@/lib/use-weekend-selection'

const COUNTRY_FLAGS: Record<string, string> = {
  Australia: '🇦🇺', China: '🇨🇳', Japan: '🇯🇵', Bahrain: '🇧🇭',
  'Saudi Arabia': '🇸🇦', USA: '🇺🇸', 'United States': '🇺🇸', Italy: '🇮🇹',
  Monaco: '🇲🇨', Spain: '🇪🇸', Canada: '🇨🇦', Austria: '🇦🇹',
  'United Kingdom': '🇬🇧', Hungary: '🇭🇺', Belgium: '🇧🇪',
  Portugal: '🇵🇹', Türkiye: '🇹🇷', Turkey: '🇹🇷',
  Netherlands: '🇳🇱', Singapore: '🇸🇬', Mexico: '🇲🇽',
  Brazil: '🇧🇷', UAE: '🇦🇪', Qatar: '🇶🇦', Azerbaijan: '🇦🇿',
}

export default function CalendarSection() {
  const { season } = useSeason()
  const setSelection = useWeekendSelection(state => state.setSelection)
  const { data, isLoading, error } = useSWR(seasonUrl('/api/schedule', season), fetchJson<ScheduleResponse>, { refreshInterval: 600000 })

  const races = data?.races ?? []
  const now = new Date()

  const nextRace = races.find(r => !raceDayPassed(r, now))
  const nextRound = nextRace?.round
  const doneCount = races.filter(r => raceDayPassed(r, now)).length
  const pct = races.length ? Math.round((doneCount / races.length) * 100) : 0

  // Auto-scroll the rail to the upcoming race — only when it's actually
  // horizontally scrollable (i.e. the mobile/strip layout, not the desktop grid).
  const railRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const c = railRef.current
    if (!c || c.scrollWidth <= c.clientWidth + 4) return
    const el = c.querySelector<HTMLElement>('[data-next="true"]')
    if (el) c.scrollLeft = Math.max(0, el.offsetLeft - 16)
  }, [races.length, nextRound])

  return (
    <Reveal className="space-y-5">
      {/* Header + season progress */}
      <RevealItem>
        <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-accent" />
            <span className="text-sm tracking-widest uppercase text-ink-muted font-cb">
              Season Calendar · {races.length} Rounds · {season}
            </span>
          </div>
          <span className="text-sm text-ink-muted font-cb tnum">
            {doneCount} done · {Math.max(races.length - doneCount, 0)} to go
          </span>
        </div>
        <div className="relative h-2 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width] duration-700"
            style={{ width: `${pct}%`, boxShadow: `0 0 16px var(--accent-glow)` }}
          />
        </div>
      </RevealItem>
      <CalendarExport season={season} />
      {data?.source === 'published-calendar' && <p className="text-xs text-ink-muted">Published FIA 2027 calendar and session timetable. Start times may change.</p>}
      {data?.source === 'jolpica-with-published-times' && <p className="text-xs text-ink-muted">Jolpica calendar with matching FIA timetable information. Start times may change.</p>}
      {data?.source === 'f1db-archive' && <p className="text-xs text-ink-muted">Historical calendar from the F1DB archive.</p>}

      {isLoading ? (
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex-none w-48 lg:w-auto lg:flex-1 h-44 glass rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : error ? <p role="status" className="text-ink-muted">Calendar temporarily unavailable.</p> : races.length === 0 ? <p className="text-ink-muted">Calendar has not been published yet.</p> : (
        <RevealItem>
          {/* Rail: horizontal scroll on mobile, full grid on large screens */}
          <div
            ref={railRef}
            className="relative flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-1 px-1
                       lg:grid lg:grid-cols-6 lg:overflow-visible lg:snap-none lg:pb-0 lg:mx-0 lg:px-0"
          >
            {races.map((r) => {
              const isPast = raceDayPassed(r, now)
              const isNext = r.round === nextRound
              const flag = COUNTRY_FLAGS[r.Circuit?.Location?.country] ?? '🏁'

              const base =
                'group flex-none w-44 lg:w-auto snap-start rounded-2xl p-5 relative overflow-hidden flex flex-col transition-all duration-300'
              const state = isNext
                ? 'bg-accent/[0.1] border border-accent/40 border-t-2 border-t-accent'
                : isPast
                ? 'bg-white/[0.015] border border-white/[0.05] opacity-60 hover:opacity-90'
                : 'bg-white/[0.04] border border-white/[0.08] hover:border-white/20'

              return (
                <div
                  key={r.round}
                  data-next={isNext}
                  className={`${base} ${state}`}
                  style={isNext ? { boxShadow: '0 0 28px var(--accent-glow)' } : undefined}
                >
                  {/* Top row: round + status */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs uppercase tracking-widest font-cb ${isNext ? 'text-accent' : 'text-ink-muted'}`}>
                      Rd {r.round}
                    </span>

                    {isNext ? (
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent text-accent-foreground font-cb">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        Next
                      </span>
                    ) : isPast ? (
                      <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.08] text-ink-muted font-cb">
                        <Check size={11} /> Done
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/15 text-ink-muted font-cb">
                        Upcoming
                      </span>
                    )}
                  </div>

                  {/* Flag + name */}
                  <div className={`text-4xl mb-2 ${isPast ? 'grayscale-[0.4]' : ''}`}>{flag}</div>
                  <div className="text-lg font-bold text-white leading-tight">
                    {r.raceName?.replace(' Grand Prix', '')}
                  </div>
                  <div className="text-xs text-ink-muted font-cb">Grand Prix</div>

                  {/* Date */}
                  <div className={`text-sm mt-3 font-medium tnum font-cb ${isNext ? 'text-accent' : 'text-ink-muted'}`}>
                    {formatRaceDate(r.localDate ?? r.date)}
                  </div>
                  <a href="#weekend-hub" onClick={() => setSelection({ season, round: r.round })} className="mt-3 text-xs text-ink-secondary hover:text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent">View weekend<span className="sr-only"> for {r.raceName}</span></a>
                  {isPast && (
                    <Link href={`/race/${r.round}?season=${season}`} className="mt-1.5 text-xs text-accent/70 hover:text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent">
                      Race details →
                    </Link>
                  )}

                  {isNext && (
                    <div
                      className="absolute inset-0 rounded-2xl pointer-events-none"
                      style={{ background: 'radial-gradient(ellipse at top right, var(--accent-subtle) 0%, transparent 70%)' }}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </RevealItem>
      )}
    </Reveal>
  )
}
