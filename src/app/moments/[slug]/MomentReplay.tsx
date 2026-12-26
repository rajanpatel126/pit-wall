'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Play } from 'lucide-react'
import { ReplayPlayer } from '@/components/dashboard/replay/RaceReplay'
import { fetchJson } from '@/lib/api-client'
import { seasonUrl } from '@/lib/season'
import type { ReplayData } from '@/lib/replay'
import type { RaceMoment } from '@/lib/race-moments'

export default function MomentReplay({ moment }: { moment: RaceMoment }) {
  const [open, setOpen] = useState(false)
  const path = seasonUrl('/api/replay?round=' + moment.round, moment.season)
  const { data, error, isLoading, mutate } = useSWR(open ? path : null, fetchJson<ReplayData>, {
    revalidateOnFocus: false, revalidateIfStale: false, errorRetryCount: 0,
  })
  const matching = data && data.season === moment.season && data.round === moment.round && data.sessionKey === moment.session
  const elapsed = data ? (moment.crossingMs - Date.parse(data.start)) / 1000 : NaN
  const cue = data && elapsed >= 0 && elapsed < data.duration ? { lap: moment.lap, elapsed } : undefined
  return (
    <section className="glass rounded-2xl p-4 sm:p-6" aria-label="Full race replay">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold">{moment.season} {moment.raceName}</h2>
          <p className="text-sm text-ink-muted">Timing tower, race control and optional track map</p>
        </div>
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface-raised px-4 text-sm font-bold"
          aria-expanded={open} onClick={() => setOpen(value => !value)}>
          <Play size={16} aria-hidden="true" />{open ? 'Close race replay' : 'Open race replay'}
        </button>
      </div>
      {open && isLoading && <p role="status" className="mt-3 text-sm">Loading recorded timing…</p>}
      {open && (error || (data && !matching)) && <p role="status" className="mt-3 text-sm text-ink-muted">
        The full replay is unavailable. The lap comparison below is still available. <button type="button" onClick={() => void mutate()} className="underline">Retry</button>
      </p>}
      {open && data && matching && <>
        <p className="mt-3 text-sm text-ink-secondary">{cue ? 'Paused at the first recorded crossing on lap ' + cue.lap + '. Press Play or restart from the beginning.' : 'The decision lap falls outside the recorded position stream. The replay starts at the first available update.'}</p>
        <ReplayPlayer data={data} cue={cue} />
      </>}
    </section>
  )
}
