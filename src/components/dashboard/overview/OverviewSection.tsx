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
import CircuitThumbnail from '@/components/dashboard/CircuitThumbnail'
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
      {next && (
        <section className="glass rounded-2xl px-4 py-4 sm:px-6" aria-label="Upcoming races">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">Coming up</h3>
            <a href="#calendar" className="dashboard-link">View full calendar <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          <ol className="mt-3 grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((race, index) => (
              <li key={race.round} className={index >= 3 ? 'hidden lg:flex' : 'flex'}>
                <a
                  href="#weekend-hub"
                  aria-current={race === next ? 'true' : undefined}
                  onClick={() => setSelection({ season, round: race.round })}
                  className="group flex w-full items-center gap-3 rounded-xl border border-border bg-canvas p-3 hover:bg-surface-raised aria-[current=true]:border-accent/50 aria-[current=true]:bg-accent/10"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-semibold group-aria-[current=true]:text-accent group-hover:text-brand">
                      <CountryFlag code={countryFlagCode(race.Circuit.Location.country)} label={race.Circuit.Location.country} className="w-5" />
                      {race.raceName}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {race.Circuit.circuitName} <span className="block">R{race.round.padStart(2, '0')} · {formatRaceDate(race.localDate ?? race.date)}</span>
                    </p>
                  </div>
                  <div className="flex w-16 shrink-0 flex-col items-center gap-1">
                    <CircuitThumbnail race={race} />
                    {race === next ? <span className="text-xs font-semibold text-accent">Next</span> : <ArrowDownRight size={14} className="text-ink-muted" aria-hidden="true" />}
                  </div>
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
