'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import { seasonUrl } from '@/lib/season'
import type { JolpicaQualifyingResult, JolpicaRace, JolpicaResult } from '@/types/jolpica'
import RaceClassification from '@/components/dashboard/last-race/RaceClassification'
import QualifyingClassification from './QualifyingClassification'

type SessionResultResponse = { session: 'qualifying'; results: JolpicaQualifyingResult[] } | { session: 'sprint'; results: JolpicaResult[] }

export default function WeekendSessionResults({ race, session }: { race: JolpicaRace; session: 'qualifying' | 'sprint' }) {
  const [opened, setOpened] = useState(false)
  const path = seasonUrl(`/api/session-results?round=${encodeURIComponent(race.round)}&session=${session}`, Number(race.season))
  const { data, error, isLoading, isValidating, mutate } = useSWR(opened ? path : null, fetchJson<SessionResultResponse>, { refreshInterval: 600_000, revalidateOnFocus: false, errorRetryCount: 1 })
  const label = session === 'qualifying' ? 'Qualifying' : 'Sprint'
  return (
    <details className="border-t border-border px-5 py-4 md:px-6" onToggle={event => setOpened(event.currentTarget.open)}>
      <summary className="font-semibold text-white cursor-pointer">{label} classification</summary>
      {opened && <div className="mt-4 space-y-3">
        {isLoading && <p className="text-sm text-ink-muted" role="status">Loading {label.toLowerCase()} results…</p>}
        {error && <p className="text-sm text-ink-muted" role="status">{label} results temporarily unavailable. <button type="button" disabled={isValidating} onClick={() => void mutate()} className="text-accent underline underline-offset-4">Retry</button></p>}
        {data && data.results.length === 0 && <p className="text-sm text-ink-muted">No {label.toLowerCase()} results are published for this round.</p>}
        {data && data.results.length > 0 && <div className="mx-auto max-w-[44rem] rounded-xl border border-border">
          <p className="px-3 py-2 text-xs text-ink-muted">{data.results.length} {data.results.length === 1 ? 'entry' : 'entries'}</p>
          {data.session === 'qualifying' ? <QualifyingClassification race={race} results={data.results} /> : <RaceClassification race={{ ...race, Results: data.results }} sessionLabel="Sprint" />}
        </div>}
      </div>}
    </details>
  )
}
