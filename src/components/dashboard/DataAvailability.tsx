'use client'

import useSWR from 'swr'
import { RefreshCw } from 'lucide-react'
import { fetchJson } from '@/lib/api-client'
import { seasonUrl } from '@/lib/season'
import { useSeason } from '@/lib/use-season'
import type { ScheduleResponse, StandingsResponse } from '@/types/jolpica'
import type { LastRaceResponse } from '@/types/openf1'

export default function DataAvailability() {
  const { season, statisticsSeason } = useSeason()
  const schedule = useSWR(seasonUrl('/api/schedule', season), fetchJson<ScheduleResponse>, { refreshInterval: 600_000 })
  const standings = useSWR(seasonUrl('/api/standings', statisticsSeason), fetchJson<StandingsResponse>, { refreshInterval: 600_000 })
  const results = useSWR(seasonUrl('/api/last-race', statisticsSeason), fetchJson<LastRaceResponse>, { refreshInterval: 600_000 })
  const unavailable = [
    { label: 'calendar', failed: Boolean(schedule.error), refresh: schedule.mutate, loading: schedule.isValidating },
    { label: 'standings', failed: Boolean(standings.error || standings.data?.driversUnavailable || standings.data?.constructorsUnavailable), refresh: standings.mutate, loading: standings.isValidating },
    { label: 'race results', failed: Boolean(results.error), refresh: results.mutate, loading: results.isValidating },
  ].filter(item => item.failed)
  if (!unavailable.length) return null

  const retrying = unavailable.some(item => item.loading)
  const retry = () => Promise.allSettled(unavailable.map(item => item.refresh()))
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3">
      <p role="status" className="text-sm text-ink-secondary">Some data is temporarily unavailable ({unavailable.map(item => item.label).join(', ')}). Previously loaded data may still be visible.</p>
      <button type="button" disabled={retrying} onClick={retry} className="inline-flex items-center gap-2 rounded-lg border border-accent/50 px-3 py-2 text-sm font-semibold text-accent disabled:opacity-60"><RefreshCw size={15} aria-hidden="true" />{retrying ? 'Retrying…' : 'Retry data'}</button>
    </div>
  )
}
