'use client'

import CountryFlag from '@/components/ui/CountryFlag'
import { countryFlagCode } from '@/lib/country-flags'
import useSWR from 'swr'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { Reveal, RevealItem } from '@/components/motion/reveal'

import { fetchJson } from '@/lib/api-client'
import { useSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { JolpicaRace, ScheduleResponse } from '@/types/jolpica'
import { useCircuitLayout } from '@/lib/use-circuit-layout'
import { raceDayPassed, formatRaceDate } from '@/lib/race-time'
import CalendarExport from './CalendarExport'
import { useWeekendSelection } from '@/lib/use-weekend-selection'

function CircuitThumbnail({ race }: { race: JolpicaRace }) {
  const { path, exact, viewBox } = useCircuitLayout(race)
  if (!path) return null

  return (
    <svg
      role="img"
      aria-label={`${race.Circuit.circuitName} ${exact ? race.season + ' layout' : 'reference map'}`}
      viewBox={viewBox}
      className="h-16 w-[28%] shrink-0 text-ink-secondary"
    >
      <path d={path} transform={exact?.transform ?? undefined} fill="none" stroke="currentColor"
        strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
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
    <Reveal className="@container space-y-5">
      {/* Header + season progress */}
      <RevealItem>
        <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-accent" />
            <span className="text-sm tracking-widest uppercase text-ink-muted">
              Season Calendar · {races.length} Rounds · {season}
            </span>
          </div>
          <span className="text-sm text-ink-muted tnum">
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
        <div className="flex gap-4 overflow-hidden @[960px]:grid @[960px]:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-none w-72 @[960px]:w-auto h-52 glass rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : error ? <p role="status" className="text-ink-muted">Calendar temporarily unavailable.</p> : races.length === 0 ? <p className="text-ink-muted">Calendar has not been published yet.</p> : (
        <RevealItem>
          {/* Rail: horizontal scroll on mobile, full grid on large screens */}
          <div
            ref={railRef}
            className="relative flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-1 px-1
                       @[500px]:grid @[500px]:grid-cols-2 @[500px]:overflow-visible @[500px]:snap-none @[500px]:pb-0 @[500px]:mx-0 @[500px]:px-0
                       @[730px]:grid-cols-3 @[960px]:grid-cols-4"
          >
            {races.map((r) => {
              const isPast = raceDayPassed(r, now)
              const isNext = r.round === nextRound

              const base =
                'group flex-none w-[min(100%,18rem)] @[500px]:w-auto snap-start rounded-2xl p-4 relative overflow-hidden flex flex-col transition-all duration-300'
              const state = isNext
                ? 'bg-accent/[0.1] border border-accent/40 border-t-2 border-t-accent'
                : isPast
                ? 'bg-white/[0.015] border border-border'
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
                    <span className={`text-xs uppercase tracking-widest ${isNext ? 'text-accent' : 'text-ink-muted'}`}>
                      Rd {r.round}
                    </span>

                    {isNext ? (
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        Next
                      </span>
                    ) : isPast ? (
                      <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.08] text-ink-muted">
                        <Check size={11} /> Done
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/15 text-ink-muted">
                        Upcoming
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 items-center justify-between gap-2">
                    <div className="min-w-0 self-start">
                      <CountryFlag code={countryFlagCode(r.Circuit.Location.country)} label={r.Circuit.Location.country} className="mb-2 w-8" />
                      <div className="text-base font-bold leading-tight">
                        {r.raceName?.replace(/ Grand Prix$/, ' GP')}
                      </div>
                      <div className="mt-1 text-sm leading-snug text-ink-secondary wrap-anywhere">
                        {r.Circuit.circuitName}
                      </div>
                    </div>
                    <CircuitThumbnail race={r} />
                  </div>

                  {/* Date */}
                  <div className={`text-sm mt-3 font-medium tnum ${isNext ? 'text-accent' : 'text-ink-muted'}`}>
                    {formatRaceDate(r.localDate ?? r.date)}
                  </div>
                  <a href="#weekend-hub" onClick={() => setSelection({ season, round: r.round })} className="dashboard-link mt-2 justify-between">
                    <span>View weekend<span className="sr-only"> for {r.raceName}</span></span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                  {isPast && (
                    <Link href={`/race/${r.round}?season=${season}`} className="dashboard-link justify-between border-t border-border">
                      <span>Race details<span className="sr-only"> for {r.raceName}</span></span>
                      <ArrowRight size={16} aria-hidden="true" />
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
          <p className="mt-3 text-xs text-ink-muted">
            {races.some(r => r.layout) && (
              <>Historical layouts by <a className="underline" href="https://github.com/f1db/f1db/tree/v2026.23.0/src/assets/circuits">Jules Roy and F1DB contributors</a> (<a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).{' '}</>
            )}
            <a className="underline" href="https://github.com/bacinger/f1-circuits">Reference maps</a> may differ from the race layout.
          </p>
        </RevealItem>
      )}
    </Reveal>
  )
}
