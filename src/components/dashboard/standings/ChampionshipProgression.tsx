'use client'

import { useState } from 'react'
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
  const series = data?.series ?? []
  const rounds = data?.rounds ?? []
  const max = Math.max(10, ...series.flatMap(driver => driver.points))
  const upper = Math.ceil(max / 50) * 50
  const left = 55, right = 20, top = 12, bottom = 30
  const x = (index: number) => left + index / Math.max(1, rounds.length) * (CHART_WIDTH - left - right)
  const y = (points: number) => top + (1 - points / upper) * (CHART_HEIGHT - top - bottom)

  return (
    <section className="glass rounded-2xl p-5 md:p-8 border-t-2 border-t-accent" aria-labelledby="progression-title">
      <div className="flex flex-wrap gap-3 items-start justify-between">
        <div><h2 id="progression-title" className="text-2xl font-bold text-white">Championship progression</h2><p className="text-sm text-white/60 mt-1">{season} · Cumulative Grand Prix and sprint points earned</p></div>
        {!opened && <button type="button" onClick={() => setOpened(true)} className="px-4 py-2 rounded-lg border border-accent/50 bg-accent/10 text-accent font-semibold">Explore points history</button>}
      </div>
      {opened && (isLoading ? <p role="status" className="mt-6 text-white/65">Loading race and sprint results…</p> : error ? <p role="status" className="mt-6 text-white/65">Points history temporarily unavailable. Try again later.</p> : rounds.length === 0 ? <p className="mt-6 text-white/65">No results published for this season.</p> : (
        <>
          <div className="mt-6 flex flex-wrap gap-2" aria-label="Toggle drivers in the chart">
            {series.map((driver, index) => <button type="button" key={driver.id} aria-pressed={!hidden.includes(driver.id)} onClick={() => setHidden(items => items.includes(driver.id) ? items.filter(id => id !== driver.id) : [...items, driver.id])} className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm ${hidden.includes(driver.id) ? 'border-white/10 text-white/45' : 'border-white/20 text-white'}`}><span className="font-bold" style={{ color: constructorColour(driver.constructorId) }}>{driver.code}</span><span className="tabular-nums">{driver.officialPoints} pts</span><span className="sr-only">Series {index + 1}</span></button>)}
          </div>
          <div className="overflow-x-auto mt-4">
            <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} className="w-full min-w-[430px]" role="img" aria-label={`Cumulative race and sprint points by round for ${season}`}>
              {[0, 1, 2, 3, 4].map(tick => {
                const value = upper * tick / 4
                return <g key={tick}><line x1={left} y1={y(value)} x2={CHART_WIDTH - right} y2={y(value)} stroke="rgba(255,255,255,.12)" /><text x={left - 8} y={y(value) + 4} textAnchor="end" fill="#aaa" fontSize="11">{Number(value.toFixed(1))}</text></g>
              })}
              {rounds.map((round, index) => (index === 0 || index === rounds.length - 1 || (index + 1) % 5 === 0) && <text key={round} x={x(index + 1)} y={CHART_HEIGHT - 8} textAnchor="middle" fill="#aaa" fontSize="11">R{round}</text>)}
              {series.map((driver, index) => !hidden.includes(driver.id) && <polyline key={driver.id} fill="none" stroke={constructorColour(driver.constructorId)} strokeWidth={2.8} strokeDasharray={DASHES[index]} strokeLinejoin="round" points={[`${x(0)},${y(0)}`, ...driver.points.map((points, i) => `${x(i + 1)},${y(points)}`)].join(' ')}><title>{driver.name}</title></polyline>)}
            </svg>
          </div>
          <p className="mt-3 text-xs text-white/60">Chart sums published race and sprint points. Official championship totals are shown above and may differ after adjustments.</p>
          <details className="mt-4 text-sm text-white/65"><summary className="cursor-pointer">View final totals as a table</summary><table className="w-full mt-3 text-left"><thead><tr><th>Driver</th><th>Earned</th><th>Official</th></tr></thead><tbody>{series.map(driver => <tr key={driver.id} className="border-t border-white/10"><td className="py-2">{driver.name}</td><td>{driver.points.at(-1)}</td><td>{driver.officialPoints}</td></tr>)}</tbody></table></details>
        </>
      ))}
    </section>
  )
}
