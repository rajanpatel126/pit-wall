'use client'

import { ArrowDownRight, MapPin } from 'lucide-react'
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

  const upcoming = data.races.filter(race => !raceDayPassed(race)).slice(0, 3)
  const next = upcoming[0]
  return (
    <div className="space-y-4">
      <WeekendHub schedule={data} />
      {next && <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass rounded-2xl px-5 py-5 sm:px-7" aria-label="Upcoming races">
          <h3 className="text-lg font-bold">Coming up</h3>
          <ol className="mt-3 divide-y divide-border">
            {upcoming.map(race => (
              <li key={race.round}>
                <a href="#weekend-hub" onClick={() => setSelection({ season, round: race.round })} className="group flex items-center gap-3 py-3 sm:gap-4">
                  <span className="rounded-lg border border-border bg-canvas px-2.5 py-2 font-mono text-xs tabular-nums text-ink-muted">R{race.round.padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1"><p className="font-semibold group-hover:text-brand">{race.raceName}</p><p className="mt-1 flex items-center gap-1 text-xs text-ink-muted"><MapPin size={12} aria-hidden="true" />{race.Circuit.Location.country} · {formatRaceDate(race.localDate ?? race.date)}</p></div>
                  <ArrowDownRight size={16} className="shrink-0 text-ink-muted" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
        </section>
        <div className="glass rounded-2xl"><CircuitCard race={next} /></div>
      </div>}
    </div>
  )
}
