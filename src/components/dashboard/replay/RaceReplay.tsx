'use client'

import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { Play, Pause, RotateCcw, Flag } from 'lucide-react'
import { fetchJson } from '@/lib/api-client'
import { seasonUrl } from '@/lib/season'
import { useStatisticsSeason } from '@/lib/use-season'
import { raceDayPassed } from '@/lib/race-time'
import { formatElapsed, raceProgress, timingGap, timingTowerAt, type ReplayData } from '@/lib/replay'
import type { ScheduleResponse } from '@/types/jolpica'
import ReplayTrack, { useReplayTrack } from './ReplayTrack'

export function ReplayPlayer({ data, cue }: { data: ReplayData; cue?: { lap: number; elapsed: number } }) {
  const [elapsed, setElapsed] = useState(cue?.elapsed ?? 0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(20)
  const [timing, setTiming] = useState<'interval' | 'gap'>('interval')
  const progress = raceProgress(data, elapsed)
  const hasGaps = Boolean(data.intervals && Object.keys(data.intervals).length)
  const ended = elapsed >= data.duration
  const positions = useMemo(() => timingTowerAt(data, elapsed), [data, elapsed])
  const trackFeed = useReplayTrack(data, elapsed, playing && !ended, speed)
  const { bufferUntil, buffering, open: mapOpen } = trackFeed
  const notices = elapsed > 0 ? data.notices.filter(item => item.time <= elapsed).reverse() : []

  useEffect(() => {
    if (!playing || ended || buffering) return
    let previousTick = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      const delta = Math.min(now - previousTick, 250) / 1000
      previousTick = now
      setElapsed(previous => Math.max(previous, Math.min(bufferUntil, previous + speed * delta)))
    }, mapOpen ? 33 : 100)
    return () => clearInterval(timer)
  }, [playing, ended, speed, bufferUntil, buffering, mapOpen])

  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-xl border border-white/10 bg-canvas p-4">
        <div className="flex flex-wrap gap-3 justify-between items-center"><div><p className="font-semibold text-white">{data.raceName}</p><p className="text-xs text-ink-muted" role="status">{buffering ? 'Buffering circuit locations…' : 'Historical OpenF1 position updates'}</p></div><div className="flex flex-wrap items-center gap-3 text-sm tabular-nums">
          {progress.lap !== undefined && <span className="font-semibold text-white">Lap {progress.lap}{data.totalLaps ? ' / ' + data.totalLaps : ''}</span>}
          {progress.finished ? <span className="inline-flex items-center gap-1 font-bold text-accent"><Flag size={16} aria-hidden="true" />Chequered flag</span> : progress.finalLap && <span className="font-bold text-brand">Final lap</span>}
          <p className="font-mono text-white">{formatElapsed(elapsed)} / {formatElapsed(data.duration)}</p>
        </div></div>
        <input type="range" min={0} max={data.duration} step={1} value={Math.floor(elapsed)} onChange={event => setElapsed(Number(event.target.value))} aria-label="Replay timeline" className="w-full mt-4 accent-accent cursor-pointer" />
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <button type="button" onClick={() => { if (ended) { setElapsed(0); setPlaying(true) } else setPlaying(value => !value) }} className="inline-flex gap-2 items-center px-4 py-2 rounded-lg bg-accent/10 border border-accent/50 text-accent">{playing && !ended ? <><Pause size={16} />Pause</> : <><Play size={16} />{ended ? 'Replay' : 'Play'}</>}</button>
          <button type="button" onClick={() => { setPlaying(false); setElapsed(0) }} className="inline-flex gap-2 items-center px-3 py-2 rounded-lg border border-white/15 text-white"><RotateCcw size={15} />Restart</button>
          {cue && <button type="button" onClick={() => { setPlaying(false); setElapsed(cue.elapsed) }} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold">Jump to lap {cue.lap}</button>}
          <label htmlFor="replay-speed" className="text-sm text-ink-muted">Speed</label><select id="replay-speed" value={speed} onChange={event => setSpeed(Number(event.target.value))} className="bg-surface border border-white/15 rounded-lg px-2 py-2 text-white">{[1, 5, 20, 60, 120].map(value => <option key={value} value={value}>{value}×</option>)}</select>
        </div>
      </div>
      <ReplayTrack data={data} feed={trackFeed} />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
        <section aria-labelledby="replay-tower-title" className="rounded-xl border border-white/10 overflow-hidden flex flex-col"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
          <h3 id="replay-tower-title" className="text-sm font-bold">Timing tower</h3>
          {hasGaps && <div className="flex rounded-lg bg-canvas p-1 text-xs" role="group" aria-label="Timing display">
            <button type="button" aria-pressed={timing === 'interval'} className="rounded-md px-2 py-2 aria-pressed:bg-surface-raised aria-pressed:font-bold" onClick={() => setTiming('interval')}>Interval</button>
            <button type="button" aria-pressed={timing === 'gap'} className="rounded-md px-2 py-2 aria-pressed:bg-surface-raised aria-pressed:font-bold" onClick={() => setTiming('gap')}>Gap to leader</button>
          </div>}
        </div><ol className="divide-y divide-white/10">{positions.map(row => {
          const driver = data.drivers.find(item => item.number === row.driver)
          const gap = row.outcome ? null : row.position === 1 ? 'Leader' : timingGap(data, row.driver, elapsed, timing)
          return <li key={row.driver} className="flex gap-2 sm:gap-3 items-center px-3 py-2"><span className={`w-9 shrink-0 text-right font-mono ${row.outcome ? 'font-bold text-brand' : 'text-ink-muted'}`} title={row.outcome?.estimated ? 'Retirement time estimated from published timing' : undefined}>{row.outcome?.status ?? `P${row.position}`}</span><span className="h-6 w-1 rounded-full" style={{ background: driver?.colour ?? '#8995A7' }} /><span className="font-bold text-white w-10">{driver?.code ?? '—'}</span><span className="min-w-0 flex-1 truncate text-sm text-ink-secondary">{driver?.name ?? `Car ${row.driver}`}</span>{hasGaps && <span className="shrink-0 font-mono text-xs tabular-nums text-ink-secondary">{gap ?? '—'}</span>}</li>
        })}</ol>{positions.length === 0 && <p className="p-4 text-ink-muted">Waiting for the first recorded position.</p>}<p className="mt-auto p-4 border-t border-white/10 text-xs text-ink-muted">{hasGaps ? 'Times in seconds. A dash means no recent sample. ' : 'Intervals unavailable for this race. '}The tower shows the latest recorded positions. Confirmed retirements use an estimated time when no retirement timestamp was published.</p></section>
        <div className="relative min-w-0 lg:min-h-48">
          <section aria-labelledby="replay-control-title" className="rounded-xl border border-white/10 overflow-hidden flex flex-col lg:absolute lg:inset-0">
            <div className="flex flex-wrap justify-between items-center gap-2 p-4 border-b border-white/10 shrink-0">
              <h3 id="replay-control-title" className="flex gap-2 items-center font-semibold text-white"><Flag size={16} aria-hidden="true" />Race control</h3>
              <span className="text-xs text-ink-muted tabular-nums">{notices.length} {notices.length === 1 ? 'message' : 'messages'}</span>
            </div>
            {notices.length > 0 ? (
              <div role="region" aria-label="Race control message history" tabIndex={0} className="min-h-0 max-h-[28rem] lg:max-h-none lg:flex-1 overflow-y-auto focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]">
                <ol className="divide-y divide-white/10">
                  {notices.map((notice, index) => (
                    <li key={`${notice.time}-${notices.length - index}`} className="p-4">
                      <p className="text-xs text-ink-muted tabular-nums">{formatElapsed(notice.time)} · {notice.category}</p>
                      <p className="mt-2 text-sm text-white break-words whitespace-pre-wrap">{notice.message}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : <p className="p-4 text-sm text-ink-muted">No recorded messages at this point.</p>}
          </section>
        </div>
      </div>
    </div>
  )
}

export default function RaceReplay() {
  const { season } = useStatisticsSeason()
  const [selected, setSelected] = useState<{ season: number; round: string } | null>(null)
  const [loaded, setLoaded] = useState<{ season: number; round: string } | null>(null)
  const { data: schedule } = useSWR(seasonUrl('/api/schedule', season), fetchJson<ScheduleResponse>, { refreshInterval: 600_000 })
  const races = schedule?.races.filter(race => raceDayPassed(race)) ?? []
  const round = selected?.season === season && races.some(race => race.round === selected.round) ? selected.round : races.at(-1)?.round
  const loadKey = loaded?.season === season && loaded.round === round && season >= 2023 ? seasonUrl(`/api/replay?round=${encodeURIComponent(loaded.round)}`, season) : null
  const { data, error, isLoading } = useSWR(loadKey, fetchJson<ReplayData>, { revalidateOnFocus: false, errorRetryCount: 0 })

  return (
    <section aria-labelledby="replay-title" className="glass rounded-2xl p-5 md:p-8 border-t-2 border-t-accent">
      <h2 id="replay-title" className="text-2xl font-bold text-white">Race replay · {season}</h2><p className="text-sm text-ink-muted mt-1">Replay historical timing at your own speed. Available for recorded races since 2023.</p>
      {season < 2023 || races.length === 0 ? <p className="mt-5 text-ink-muted">No eligible historical races in this season.</p> : <div className="flex flex-wrap gap-3 items-end mt-5"><div className="flex flex-col gap-1 w-full sm:w-auto"><label htmlFor="replay-round" className="text-xs text-ink-muted">Select a race</label><select id="replay-round" value={round} onChange={event => setSelected({ season, round: event.target.value })} className="bg-surface border border-white/20 rounded-lg px-3 py-2 text-white">{races.map(race => <option key={race.round} value={race.round}>{race.raceName}</option>)}</select></div><button type="button" onClick={() => round && setLoaded({ season, round })} className="px-4 py-2 rounded-lg bg-accent/10 border border-accent/50 text-accent font-semibold">Load race replay</button></div>}
      {isLoading && <p role="status" className="text-ink-muted mt-5">Loading recorded timing…</p>}
      {error && <p role="status" className="text-ink-muted mt-5">Replay data is currently unavailable for this race.</p>}
      {data && <ReplayPlayer key={`${data.season}-${data.round}`} data={data} />}
    </section>
  )
}
