'use client'

import { teamSeriesColour } from '@/lib/theme'
import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import { seasonUrl } from '@/lib/season'
import { useStatisticsSeason } from '@/lib/use-season'
import { constructorColour } from '@/lib/teams'
import type { ProgressionSeries } from '@/lib/progression'

interface ProgressionResponse { season: number; rounds: number[]; series: ProgressionSeries[] }

const CHART_WIDTH = 800
const CHART_HEIGHT = 300
const DASHES = ['', '8 4', '2 4', '12 4 2 4', '5 3', '4 7', '14 6', '1 5']

export default function ChampionshipProgression() {
  const { season } = useStatisticsSeason()
  const [opened, setOpened] = useState(false)
  const [hidden, setHidden] = useState<string[]>([])
  const { data, error, isLoading } = useSWR(opened ? seasonUrl('/api/progression', season) : null, fetchJson<ProgressionResponse>, { revalidateOnFocus: false, errorRetryCount: 1, dedupingInterval: 60_000 })
  const series = useMemo(() => (data?.series ?? []).map((driver, index) => ({
    ...driver,
    colour: teamSeriesColour(constructorColour(driver.constructorId)),
    dash: DASHES[index],
  })), [data])
  const rounds = data?.rounds ?? []
  const max = Math.max(10, ...series.flatMap(driver => driver.points))
  const upper = Math.ceil(max / 50) * 50
  const left = 55, right = 20, top = 12, bottom = 30
  const x = (index: number) => left + index / Math.max(1, rounds.length) * (CHART_WIDTH - left - right)
  const y = (points: number) => top + (1 - points / upper) * (CHART_HEIGHT - top - bottom)

  return (
    <section className="glass rounded-2xl p-5 md:p-8 border-t-2 border-t-accent" aria-labelledby="progression-title">
      <div className="flex flex-wrap gap-3 items-start justify-between">
        <div><h2 id="progression-title" className="text-2xl font-bold text-white">Championship progression</h2><p className="text-sm text-ink-muted mt-1">{season} · Cumulative Grand Prix and sprint points earned</p></div>
        {!opened && <button type="button" onClick={() => setOpened(true)} className="px-4 py-2 rounded-lg border border-accent/50 bg-accent/10 text-accent font-semibold">Explore points history</button>}
      </div>
      {opened && (isLoading ? <p role="status" className="mt-6 text-ink-muted">Loading race and sprint results…</p> : error ? <p role="status" className="mt-6 text-ink-muted">Points history temporarily unavailable. Try again later.</p> : rounds.length === 0 ? <p className="mt-6 text-ink-muted">No results published for this season.</p> : (
        <>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Toggle drivers in the chart">
            {series.map(driver => {
              const visible = !hidden.includes(driver.id)
              return (
                <button type="button" key={driver.id} aria-pressed={visible} aria-label={`${driver.name}, ${driver.officialPoints} points`} onClick={() => setHidden(items => items.includes(driver.id) ? items.filter(id => id !== driver.id) : [...items, driver.id])} className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm ${visible ? 'border-white/20 text-white' : 'border-white/10 text-ink-muted'}`}>
                  <svg width="26" height="8" aria-hidden="true" className="shrink-0" style={{ opacity: visible ? 1 : 0.5 }}><line x1="0" x2="26" y1="4" y2="4" stroke={driver.colour} strokeWidth="3" strokeDasharray={driver.dash} /></svg>
                  <span className="font-bold" style={{ color: driver.colour }}>{driver.code}</span>
                  <span className="tabular-nums">{driver.officialPoints} pts</span>
                </button>
              )
            })}
          </div>
          <div className="overflow-x-auto mt-4">
            <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} className="w-full min-w-[430px]" role="img" aria-label={`Cumulative race and sprint points by round for ${season}`}>
              {[0, 1, 2, 3, 4].map(tick => {
                const value = upper * tick / 4
                return <g key={tick}><line x1={left} y1={y(value)} x2={CHART_WIDTH - right} y2={y(value)} stroke="var(--chart-grid)" /><text x={left - 8} y={y(value) + 4} textAnchor="end" fill="var(--text-muted)" fontSize="11">{Number(value.toFixed(1))}</text></g>
              })}
              {rounds.map((round, index) => (index === 0 || index === rounds.length - 1 || (index + 1) % 5 === 0) && <text key={round} x={x(index + 1)} y={CHART_HEIGHT - 8} textAnchor="middle" fill="var(--text-muted)" fontSize="11">R{round}</text>)}
              {series.map(driver => !hidden.includes(driver.id) && <polyline key={driver.id} fill="none" stroke={driver.colour} strokeWidth={2.8} strokeDasharray={driver.dash} strokeLinejoin="round" points={[`${x(0)},${y(0)}`, ...driver.points.map((points, i) => `${x(i + 1)},${y(points)}`)].join(' ')}><title>{driver.name}</title></polyline>)}
            </svg>
          </div>
          <p className="mt-3 text-xs text-ink-muted">Chart sums published race and sprint points. Official championship totals are shown above and may differ after adjustments.</p>
          <details className="mt-4 text-sm text-ink-muted"><summary className="cursor-pointer">View final totals as a table</summary><table className="w-full mt-3 text-left"><thead><tr><th>Driver</th><th>Earned</th><th>Official</th></tr></thead><tbody>{series.map(driver => <tr key={driver.id} className="border-t border-white/10"><td className="py-2">{driver.name}</td><td>{driver.points.at(-1)}</td><td>{driver.officialPoints}</td></tr>)}</tbody></table></details>
        </>
      ))}
    </section>
  )
}
