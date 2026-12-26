'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import { DRIVERS, isProfileDriver } from '@/lib/teams'
import { useStatisticsSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import { sessionStart } from '@/lib/race-time'
import type { JolpicaRace, JolpicaRaceResult } from '@/types/jolpica'

interface WeekendPick { season: number; round: number; driver: string; podium: boolean }

export default function WeekendCall({ races, driverCode, now }: { races: JolpicaRace[]; driverCode: string; now: number }) {
  const { season: statsYear } = useStatisticsSeason()
  const { data, mutate } = useSWR('/api/calls/weekend', fetchJson<{ calls: WeekendPick[] }>, { errorRetryCount: 1 })
  const { data: latest } = useSWR(seasonUrl('/api/last-race', statsYear), fetchJson<{ race: JolpicaRaceResult | null }>, { refreshInterval: 600000 })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const driver = DRIVERS.find(item => item.code === driverCode)
  const next = races.find(race => Date.parse(sessionStart(race.date, race.time) ?? '') > now)
  const start = next && sessionStart(next.date, next.time)
  const pick = data?.calls.find(item => item.season === Number(next?.season) && item.round === Number(next?.round))
  const last = latest?.race
  const previous = data?.calls.find(item => item.season === Number(last?.season) && item.round === Number(last?.round))
  const result = last?.Results.find(row => isProfileDriver(row.Driver, previous?.driver ?? driverCode))
  if (!driver || (!next && !result)) return null

  async function answer(podium: boolean) {
    if (!next || pending) return
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/calls/weekend', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ season: Number(next.season), round: Number(next.round), driver: driverCode, podium }),
        signal: AbortSignal.timeout(15000),
      })
      await mutate()
      if (!response.ok) setError('Could not save your call. Refresh and try again before the race.')
    } catch { setError('Could not reach the server. Try again.') }
    finally { setPending(false) }
  }

  return (
    <section className="grid gap-3 md:grid-cols-2" aria-label="Your race calls">
      {next && start && <div className="glass rounded-2xl p-5">
        <p className="text-sm text-ink-muted">{next.raceName} · {next.season}</p>
        <h2 className="mt-1 text-lg font-bold">{pick ? 'Your weekend call' : 'Will ' + driver.lastName + ' finish on the podium?'}</h2>
        {pick ? <p className="mt-2 text-ink-secondary">{pick.driver} · {pick.podium ? 'Podium' : 'Outside the top three'}. Check back for the official result.</p> :
          <div className="mt-3 flex gap-2">
            {['Yes', 'No'].map((label, index) => <button key={label} type="button" disabled={pending} onClick={() => answer(index === 0)} className="min-h-11 rounded-xl border border-border px-5 font-semibold hover:bg-surface-raised">{label}</button>)}
          </div>}
        <p className="mt-2 text-xs text-ink-muted">One call per race · {new Date(start).toLocaleString()} local start</p>
        {error && !pick && <p role="alert" className="mt-2 text-sm">{error}</p>}
      </div>}
      {last && result && <div className="glass rounded-2xl p-5">
        <p className="text-sm text-ink-muted">{last.raceName} · {last.season}</p>
        <h2 className="mt-1 text-lg font-bold">{result.Driver.familyName} · {/^[0-9]+$/.test(result.positionText) ? 'P' + result.positionText : result.positionText}</h2>
        <p className="mt-2 text-sm text-ink-secondary">{Number(result.grid) > 0 && 'Started P' + result.grid + ' · '}{result.laps} laps · {result.status}</p>
        {previous && <p className="mt-2 font-semibold text-accent">You called {previous.podium ? 'a podium' : 'a finish outside the top three'}.
          {previous.podium === ['1', '2', '3'].includes(result.positionText) ? ' You got it right.' : ' The result went the other way.'}</p>}
        <a href="#last-race" className="dashboard-link mt-3">Race results and tyre strategy</a>
      </div>}
    </section>
  )
}
