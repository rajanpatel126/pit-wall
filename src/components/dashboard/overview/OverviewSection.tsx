'use client'

import { ArrowDownRight, ArrowRight } from 'lucide-react'
import CountryFlag from '@/components/ui/CountryFlag'
import { countryFlagCode } from '@/lib/country-flags'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import { formatRaceDate, raceDayPassed } from '@/lib/race-time'
import { seasonUrl } from '@/lib/season'
import { useSeason } from '@/lib/use-season'
import { useWeekendSelection } from '@/lib/use-weekend-selection'
import type { ScheduleResponse } from '@/types/jolpica'
import CircuitCard from './CircuitCard'
import WeekendHub from './WeekendHub'

export default function OverviewSection() {
  const { season } = useSeason()
  const setSelection = useWeekendSelection(state => state.setSelection)
  const { data, error, isLoading } = useSWR(seasonUrl('/api/schedule', season), fetchJson<ScheduleResponse>, { refreshInterval: 600_000 })

  if (!data?.races.length) {
    return <div className="glass rounded-2xl p-6"><h2 className="text-xl font-bold">Race weekend</h2><p className="mt-2 text-sm text-ink-muted">{isLoading ? 'Loading schedule…' : error ? 'Schedule temporarily unavailable.' : 'Schedule has not been published yet.'}</p></div>
  }

  const now = new Date()
  const upcoming = data.races.filter(race => !raceDayPassed(race, now)).slice(0, 6)
  const next = upcoming[0]
  return (
    <div className="space-y-4">
      <WeekendHub schedule={data} />
      {next && <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass flex flex-col rounded-2xl px-5 py-5 sm:px-7" aria-label="Upcoming races">
          <h3 className="text-lg font-bold">Coming up</h3>
          <ol className="mt-3 flex flex-col lg:flex-1">
            {upcoming.map((race, index) => (
              <li key={race.round} className={index >= 3 ? 'hidden border-t border-border lg:flex lg:flex-1' : 'flex border-t border-border first:border-0 lg:flex-1'}>
                <a
                  href="#weekend-hub"
                  aria-current={race === next ? 'true' : undefined}
                  onClick={() => setSelection({ season, round: race.round })}
                  className="group flex w-full items-center gap-3 py-3 focus-visible:outline-2 focus-visible:outline-accent sm:gap-4"
                >
                  <span className="rounded-lg border border-border bg-canvas px-2.5 py-2 font-mono text-xs tabular-nums text-ink-muted group-aria-[current=true]:border-accent group-aria-[current=true]:bg-accent/10 group-aria-[current=true]:text-accent">R{race.round.padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-semibold group-aria-[current=true]:text-accent group-hover:text-brand">
                      <CountryFlag code={countryFlagCode(race.Circuit.Location.country)} label={race.Circuit.Location.country} className="w-5" />
                      {race.raceName}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {race.Circuit.circuitName} <span className="whitespace-nowrap">· {formatRaceDate(race.localDate ?? race.date)}</span>
                    </p>
                  </div>
                  {race === next && <span className="hidden text-xs font-semibold text-accent sm:inline">Next</span>}
                  <ArrowDownRight size={16} className="shrink-0 text-ink-muted" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
          <a href="#calendar" className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-4 text-sm font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">
            View full calendar <ArrowRight size={16} aria-hidden="true" />
          </a>
        </section>
        <div className="glass rounded-2xl"><CircuitCard race={next} /></div>
      </div>}
    </div>
  )
}
