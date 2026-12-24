'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import type { LiveSnapshot } from '@/lib/live-data'

const COMPOUND_COLOUR: Record<string, string> = { SOFT: '#e8002d', MEDIUM: '#ffc906', HARD: '#ffffff', INTERMEDIATE: '#39b54a', WET: '#4285ff' }

function formatGap(value: number | string | null): string {
  return typeof value === 'number' ? `${value >= 0 ? '+' : ''}${value.toFixed(3)}s` : value ?? '—'
}

export default function LiveRaceCentre() {
  const [enabled, setEnabled] = useState(false)
  const { data, error, isLoading } = useSWR(enabled ? '/api/live' : null, fetchJson<LiveSnapshot>, { refreshInterval: data => data?.state === 'disabled' ? 0 : data?.state === 'offseason' ? 120_000 : 30_000, revalidateOnFocus: false, errorRetryCount: 1 })
  const status = data?.state
  const label = status === 'live' ? 'Recent timing' : status === 'stale' ? 'Delayed / stale' : status === 'waiting' ? 'Waiting for data' : status === 'offseason' ? 'No active session' : status === 'disabled' ? 'Live feed not configured' : 'Timing unavailable'
  return (
    <section className="glass rounded-2xl p-5 md:p-8 border-t-2 border-t-accent" aria-labelledby="live-title">
      <div className="flex flex-wrap items-start gap-3 justify-between"><div><h2 id="live-title" className="text-2xl font-bold text-white">Live race centre</h2><p className="text-sm text-ink-muted mt-1">Current-session positions, gaps, tyre stints and race-control messages.</p></div><button type="button" onClick={() => setEnabled(value => !value)} className="px-4 py-2 rounded-lg border border-accent/50 bg-accent/10 text-accent font-semibold">{enabled ? 'Stop updates' : 'Open live timing'}</button></div>
      {enabled && <div className="mt-5 space-y-4"><div className="rounded-xl border border-white/10 p-4 flex flex-wrap gap-3 items-center justify-between"><div><p className="font-semibold text-white">{isLoading ? 'Connecting…' : error ? 'Timing unavailable' : label}</p>{data?.session && <p className="text-sm text-ink-muted">{data.session.name} · {data.session.circuit}</p>}</div>{data?.updatedAt && <p className="text-xs text-ink-muted">Last data: {new Date(data.updatedAt).toLocaleTimeString()}</p>}</div>
        {status === 'disabled' && <p role="status" className="text-ink-muted text-sm">Live access requires a configured OpenF1 subscription. The historical replay and scheduled weekend hub are available separately.</p>}
        {!!data?.rows.length && <div className="overflow-x-auto rounded-xl border border-white/10"><table className="min-w-[520px] w-full text-left text-sm"><thead className="bg-white/5 text-ink-muted"><tr><th className="p-3">Pos</th><th className="p-3">Driver</th><th className="p-3">Gap</th><th className="p-3">Interval</th><th className="p-3">Tyre</th></tr></thead><tbody className="divide-y divide-white/10">{data.rows.map(row => <tr key={row.number}><td className="p-3 font-mono">{row.position ?? '—'}</td><td className="p-3"><span className="inline-block w-1 h-4 align-middle rounded-full mr-2" style={{ background: row.colour }} /><span className="font-semibold">{row.code}</span></td><td className="p-3 font-mono">{formatGap(row.gap)}</td><td className="p-3 font-mono">{formatGap(row.interval)}</td><td className="p-3">{row.compound ? <span style={{ color: COMPOUND_COLOUR[row.compound] }}>{row.compound} {row.tyreAge !== null && `· ${row.tyreAge}L`}</span> : '—'}</td></tr>)}</tbody></table></div>}
        {!!data?.notices.length && <div className="space-y-2"><h3 className="font-semibold text-white">Race control</h3>{data.notices.map((item, index) => <div className="rounded-lg border border-white/10 p-3" key={`${item.date}-${index}`}><p className="text-xs text-ink-muted">{new Date(item.date).toLocaleTimeString()} · {item.category}</p><p className="text-sm text-white mt-1">{item.message}</p></div>)}</div>}
        <p className="text-xs text-ink-muted">OpenF1 · refreshes approximately every 30 seconds while open. Missing or delayed values are shown explicitly.</p></div>}
    </section>
  )
}
