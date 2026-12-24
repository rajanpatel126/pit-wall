'use client'

import { Map, Navigation2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import type { ReplayData } from '@/lib/replay'
import { carLocationAt, projectTrack, trackWindowSeconds, type ReplayLocations, type ReplayOutline } from '@/lib/replay-track'
import { seasonUrl } from '@/lib/season'
import { teamText } from '@/lib/theme'

const width = 720
const height = 390
const settings = { revalidateOnFocus: false, revalidateIfStale: false, errorRetryCount: 0 }

export function useReplayTrack(data: ReplayData, elapsed: number, playing: boolean, speed: number) {
  const [open, setOpen] = useState(false)
  const base = seasonUrl(`/api/replay/track?round=${encodeURIComponent(data.round)}`, data.season)
  const start = Date.parse(data.start)
  const cursor = start + elapsed * 1000
  const from = Math.floor(cursor / (trackWindowSeconds * 1000)) * trackWindowSeconds
  const outline = useSWR(open ? `${base}&mode=outline` : null, fetchJson<ReplayOutline>, settings)
  const canLoadCars = open && Boolean(outline.data?.points.length) && Number.isFinite(from)
  const locationKey = `${base}&mode=locations&from=`
  const locations = useSWR(canLoadCars ? `${locationKey}${from}` : null, fetchJson<ReplayLocations>, settings)
  const nextFrom = from + trackWindowSeconds
  const boundary = (nextFrom * 1000 - start) / 1000
  const prefetch = canLoadCars && playing && boundary <= data.duration
  const next = useSWR(prefetch ? `${locationKey}${nextFrom}` : null, fetchJson<ReplayLocations>, settings)
  const prefetchFar = prefetch && speed >= 60 && Boolean(next.data) && boundary + trackWindowSeconds <= data.duration
  useSWR(prefetchFar ? `${locationKey}${nextFrom + trackWindowSeconds}` : null, fetchJson<ReplayLocations>, settings)

  let bufferUntil = data.duration
  if (open && playing) {
    if ((!outline.data && !outline.error) || (canLoadCars && !locations.data && !locations.error)) bufferUntil = elapsed
    else if (prefetch && !next.data && !next.error) bufferUntil = Math.max(elapsed, boundary - 0.01)
  }
  const buffering = playing && elapsed < data.duration && bufferUntil - elapsed < 0.001
  return { open, setOpen, outline, locations, from, cursor, bufferUntil, buffering }
}

export default function ReplayTrack({ data, feed }: { data: ReplayData; feed: ReturnType<typeof useReplayTrack> }) {
  const [focus, setFocus] = useState('')
  const { open, setOpen, from, cursor, buffering } = feed
  const { data: outline, isLoading, error, mutate } = feed.outline
  const { data: locations, isLoading: loadingCars, error: carError, mutate: retryCars } = feed.locations
  const track = useMemo(() => {
    if (!outline?.points.length) return null
    const project = projectTrack(outline.points, width, height)
    const path = outline.points.map(point => project(point).map(value => value.toFixed(1)).join(',')).join(' ')
    return { project, path, start: project(outline.points[0]) }
  }, [outline])

  const markers = track && locations?.from === from ? data.drivers.flatMap(driver => {
    const series = locations.cars[driver.number]
    const point = series && carLocationAt(series, cursor - from * 1000)
    if (!point) return []
    const [x, y] = track.project(point)
    if (x < 10 || x > width - 10 || y < 10 || y > height - 10) return []
    return [{ driver, x, y }]
  }) : []

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface" aria-labelledby="replay-map-title">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <h3 id="replay-map-title" className="flex items-center gap-2 text-sm font-bold"><Map size={18} className="text-brand" aria-hidden="true" />Circuit replay</h3>
        <button type="button" className="min-h-10 rounded-lg border border-border bg-canvas px-3 text-xs font-bold hover:bg-surface-raised" aria-expanded={open} aria-controls="replay-map-panel" onClick={() => setOpen(value => !value)}>{open ? 'Hide track map' : 'Show track map'}</button>
      </div>
      <div id="replay-map-panel" hidden={!open}>
        {isLoading && <p role="status" className="px-5 pb-5 text-sm text-ink-muted">Loading the recorded circuit trace…</p>}
        {error && <p role="status" className="px-5 pb-5 text-sm text-ink-muted">Circuit telemetry is temporarily unavailable. <button type="button" onClick={() => void mutate()} className="font-semibold text-brand underline">Retry map</button></p>}
        {outline && !track && <p className="px-5 pb-5 text-sm text-ink-muted">No complete location trace was published for this race.</p>}
        {track && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border bg-canvas px-4 py-2.5 sm:px-5">
              <label className="flex min-w-0 items-center gap-2 text-xs font-medium text-ink-muted"><Navigation2 size={14} aria-hidden="true" />Highlight
                <select aria-label="Highlight a driver on the replay map" value={focus} onChange={event => setFocus(event.target.value)} className="min-h-9 min-w-0 max-w-[12rem] rounded-lg border border-border bg-surface px-2 text-white">
                  <option value="">All drivers</option>
                  {data.drivers.map(driver => <option key={driver.number} value={driver.number}>{driver.code} · {driver.name}</option>)}
                </select>
              </label>
              <p className="text-xs text-ink-muted">{carError ? <><span>Locations unavailable.</span> <button type="button" onClick={() => void retryCars()} className="text-brand underline">Retry locations</button></> : buffering ? 'Buffering the next track segment…' : loadingCars ? 'Loading recorded locations…' : `${markers.length} ${markers.length === 1 ? 'car' : 'cars'} with a recent sample`}</p>
            </div>
            <div className="relative overflow-hidden bg-canvas p-2 sm:p-4" style={{ backgroundImage: 'radial-gradient(var(--chart-grid) 1px, transparent 1px)', backgroundSize: '18px 18px' }}>
              <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block w-full max-h-[29rem]" role="img" aria-label={`${data.raceName} circuit replay map`}>
                <polyline points={track.path} fill="none" stroke="var(--chart-grid)" strokeWidth={15} strokeLinejoin="round" strokeLinecap="round" />
                <polyline points={track.path} fill="none" stroke="var(--text-muted)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                <rect x={track.start[0] - 4} y={track.start[1] - 4} width={8} height={8} rx={1} fill="var(--text-primary)" aria-label="Start and finish" />
                {markers.map(({ driver, x, y }) => {
                  const highlighted = focus === String(driver.number)
                  return (
                    <g key={driver.number} data-driver={driver.code} opacity={focus && !highlighted ? 0.45 : 1}>
                      <title>{driver.name}</title>
                      <circle cx={x} cy={y} r={highlighted ? 8 : 5.5} fill={teamText(driver.colour)} stroke="var(--base)" strokeWidth={2} />
                      {(!focus || highlighted) && <text x={x} y={y - 10} paintOrder="stroke" stroke="var(--base)" strokeWidth={4} textAnchor="middle" fontSize={highlighted ? 15 : 13} fontWeight="700" fill="var(--text-primary)">{driver.code}</text>}
                    </g>
                  )
                })}
              </svg>
            </div>
            <p className="border-t border-border px-4 py-3 text-xs text-ink-muted sm:px-5">Circuit traced from a recorded lap. Approximate car locations from OpenF1 follow the replay timeline. Cars disappear when recent samples are missing.</p>
          </>
        )}
      </div>
    </section>
  )
}
