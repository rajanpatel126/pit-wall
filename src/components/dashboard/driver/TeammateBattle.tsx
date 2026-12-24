'use client'

import { teamText } from '@/lib/theme'
import { useState } from 'react'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import { seasonUrl } from '@/lib/season'
import { useStatisticsSeason } from '@/lib/use-season'
import { usePitWallStore } from '@/lib/store'
import { constructorColour, isProfileDriver, selectableDrivers, TEAMS } from '@/lib/teams'
import type { HeadToHead } from '@/lib/comparison'
import type { StandingsResponse } from '@/types/jolpica'

interface ComparisonResponse { race: HeadToHead | null; qualifying: HeadToHead | null; grid?: HeadToHead | null }

export default function TeammateBattle() {
  const { season } = useStatisticsSeason()
  const { driverCode, teamId } = usePitWallStore()
  const [selection, setSelection] = useState<{ season: number; id: string } | null>(null)
  const [showHeadToHead, setShowHeadToHead] = useState(false)
  const { data, error } = useSWR(seasonUrl('/api/standings', season), fetchJson<StandingsResponse>, { refreshInterval: 600_000 })
  const standings = data?.drivers ?? []
  const myStanding = standings.find(item => isProfileDriver(item.Driver, driverCode))
  const constructor = myStanding?.Constructors.at(-1)?.constructorId
  const all = standings.length ? standings.filter(item => item.Driver.code && !isProfileDriver(item.Driver, driverCode)).map(item => ({
    id: item.Driver.driverId, code: item.Driver.code, name: `${item.Driver.givenName} ${item.Driver.familyName}`, points: item.points, wins: item.wins,
    colour: constructorColour(item.Constructors.at(-1)?.constructorId), teammate: Boolean(constructor && item.Constructors.at(-1)?.constructorId === constructor),
  })) : (season >= 2026 && season <= 2027 ? selectableDrivers(season) : []).filter(driver => driver.code !== driverCode).map(driver => ({
    id: driver.code, code: driver.code, name: `${driver.firstName} ${driver.lastName}`, points: null, wins: null, colour: TEAMS[driver.teamId].primary, teammate: driver.teamId === teamId,
  }))
  const rival = all.find(item => selection?.season === season && item.id === selection.id) ?? all.find(item => item.teammate) ?? all[0]
  const comparisonKey = rival && myStanding && showHeadToHead ? seasonUrl(`/api/compare?first=${encodeURIComponent(driverCode)}&second=${encodeURIComponent(rival.code)}&firstId=${encodeURIComponent(myStanding.Driver.driverId)}&secondId=${encodeURIComponent(rival.id)}`, season) : null
  const { data: comparison, error: comparisonError, isLoading } = useSWR(comparisonKey, fetchJson<ComparisonResponse>, { revalidateOnFocus: false, errorRetryCount: 1 })
  if (data && !data.driversUnavailable && !myStanding) return <section className="glass rounded-2xl p-4 sm:p-6 border-t-2 border-t-accent"><h2 className="text-xl font-bold">Teammate battle · {season}</h2><p className="mt-2 text-sm text-ink-muted">Your favorite driver has no published standings in this season.</p></section>
  if (!rival) return null
  const showGrid = !comparison?.qualifying?.compared && Boolean(comparison?.grid?.compared)

  const renderMetric = (label: string, value: HeadToHead | null | undefined) => (
    <div className="rounded-xl border border-border px-3 py-3">
      <p className="text-sm text-ink-muted">{label}</p>
      <div className="flex justify-between items-baseline gap-2 my-2 text-2xl font-bold tabular-nums"><span className="text-accent">{value?.compared ? value.first : '—'}</span><span className="text-ink-muted text-xs text-center font-medium">{value ? `${value.compared} shared ${value.compared === 1 ? 'round' : 'rounds'}` : 'Data unavailable'}</span><span style={{ color: teamText(rival.colour) }}>{value?.compared ? value.second : '—'}</span></div>
      <div className="h-2 rounded-full bg-border overflow-hidden flex" aria-hidden="true">
        {value && value.compared > 0 && <><div className="bg-accent" style={{ width: `${value.first / value.compared * 100}%` }} /><div className="bg-white/20" style={{ width: `${value.ties / value.compared * 100}%` }} /><div style={{ backgroundColor: rival.colour, width: `${value.second / value.compared * 100}%` }} /></>}
      </div>
      {value && value.ties > 0 && <p className="text-xs text-ink-muted mt-2">{value.ties} tied</p>}
    </div>
  )

  return (
    <section className="glass rounded-2xl p-4 sm:p-6 border-t-2 border-t-accent" aria-labelledby="battle-title">
      <div className="flex flex-wrap gap-3 justify-between items-center mb-4">
        <div><h2 id="battle-title" className="text-xl font-bold">Teammate battle</h2><p className="text-sm text-ink-muted mt-1">{season} · Compare shared race and qualifying rounds</p></div>
        <div className="flex flex-col gap-1 w-full sm:w-auto sm:max-w-xs"><label htmlFor="rival" className="text-xs text-ink-muted">Compare against</label><select id="rival" value={rival.id} onChange={event => setSelection({ season, id: event.target.value })} className="max-w-full bg-canvas border border-border rounded-lg px-3 py-2">{all.map(item => <option key={item.id} value={item.id}>{item.name}{item.teammate ? ' · Teammate' : ''}</option>)}</select></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-accent/10 p-3 sm:p-4 border border-accent/40"><p className="font-bold text-accent">{driverCode}</p><p className="text-2xl font-bold tabular-nums mt-1">{myStanding?.points ?? '—'} <span className="text-xs text-ink-muted">PTS</span></p><p className="text-sm text-ink-muted">{myStanding?.wins ?? '—'} {myStanding?.wins === '1' ? 'win' : 'wins'}</p></div>
          <div className="rounded-xl p-3 sm:p-4 bg-canvas border border-border" style={{ borderTopColor: rival.colour }}><p className="font-bold" style={{ color: teamText(rival.colour) }}>{rival.code}</p><p className="text-2xl font-bold tabular-nums mt-1">{rival.points ?? '—'} <span className="text-xs text-ink-muted">PTS</span></p><p className="text-sm text-ink-muted">{rival.wins ?? '—'} {rival.wins === '1' ? 'win' : 'wins'}</p></div>
        </div>
        {showHeadToHead ? <div className="grid gap-3 sm:grid-cols-2">{renderMetric('Race finishes', comparison?.race)}{showGrid ? renderMetric('Starting grid', comparison?.grid) : renderMetric('Qualifying', comparison?.qualifying)}</div> : <button type="button" onClick={() => setShowHeadToHead(true)} className="justify-self-start px-4 py-2 rounded-lg border border-accent/50 bg-accent/10 text-accent font-semibold">Load head-to-head</button>}
      </div>
      <p className="text-xs text-ink-muted mt-3" role="status">{isLoading ? 'Loading comparisons…' : error || data?.driversUnavailable || comparisonError ? 'Some statistics are temporarily unavailable.' : showGrid ? 'No shared qualifying classifications are available. The starting grid reflects official grid positions, including penalties.' : 'Race comparison counts rounds where both drivers have a classified numeric finish. Qualifying uses published positions.'}</p>
    </section>
  )
}
