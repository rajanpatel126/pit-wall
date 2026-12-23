import { NextResponse } from 'next/server'
import { currentSeason, parseSeason } from '@/lib/season'
import { JOLPICA_BASE, publicData, upstreamJson } from '@/lib/upstream'
import { comparePositions, qualifyingPositions, racePositions } from '@/lib/comparison'
import type { JolpicaResponse } from '@/types/jolpica'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const first = params.get('first')?.toUpperCase()
  const second = params.get('second')?.toUpperCase()
  if (season === null || !first || !second || !/^[A-Z]{3}$/.test(first) || !/^[A-Z]{3}$/.test(second) || first === second) {
    return NextResponse.json({ error: 'Invalid season or drivers' }, { status: 400 })
  }

  if (season > currentSeason()) return publicData({ race: null, qualifying: null })
  try {
    const standings = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/driverStandings.json`)
    const drivers = standings.MRData.StandingsTable?.StandingsLists[0]?.DriverStandings ?? []
    const ids = [first, second].map(code => drivers.find(driver => driver.Driver.code === code)?.Driver.driverId)
    if (!ids.every(id => id && /^[a-z0-9_]+$/i.test(id))) return publicData({ race: null, qualifying: null })
    const [a, b] = ids as [string, string]

    const fetchResults = (id: string, kind: 'results' | 'qualifying') => upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/drivers/${id}/${kind}.json`)
    const [raceA, raceB, qualA, qualB] = await Promise.allSettled([
      fetchResults(a, 'results'), fetchResults(b, 'results'), fetchResults(a, 'qualifying'), fetchResults(b, 'qualifying'),
    ])
    const race = raceA.status === 'fulfilled' && raceB.status === 'fulfilled'
      ? comparePositions(racePositions(raceA.value.MRData.RaceTable?.Races ?? [], a), racePositions(raceB.value.MRData.RaceTable?.Races ?? [], b)) : null
    const qualifying = qualA.status === 'fulfilled' && qualB.status === 'fulfilled'
      ? comparePositions(qualifyingPositions(qualA.value.MRData.RaceTable?.Races ?? [], a), qualifyingPositions(qualB.value.MRData.RaceTable?.Races ?? [], b)) : null

    if (!race && !qualifying) return NextResponse.json({ error: 'Comparison temporarily unavailable' }, { status: 502 })
    return publicData({ race, qualifying })
  } catch {
    return NextResponse.json({ error: 'Comparison temporarily unavailable' }, { status: 502 })
  }
}
