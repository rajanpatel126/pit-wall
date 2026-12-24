import { NextResponse } from 'next/server'
import { currentSeason, parseSeason } from '@/lib/season'
import { publicData } from '@/lib/upstream'
import { comparePositions, qualifyingPositions, racePositions, gridPositions } from '@/lib/comparison'
import { getSeasonRaceResults, getSeasonQualifyingResults } from '@/lib/season-results'
import { getDriverStandings } from '@/lib/standings'
import { raceDataProvenance } from '@/lib/history-source'
import { resolveDriverCode } from '@/lib/teams'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const first = params.get('first')?.toUpperCase()
  const second = params.get('second')?.toUpperCase()
  const firstId = params.get('firstId'), secondId = params.get('secondId')
  if (season === null || !first || !second || !/^[A-Z]{3}$/.test(first) || !/^[A-Z]{3}$/.test(second) || first === second) {
    return NextResponse.json({ error: 'Invalid season or drivers' }, { status: 400 })
  }

  if (season > currentSeason()) return publicData({ race: null, qualifying: null })
  try {
    const drivers = await getDriverStandings(season)
    const ids = [[first, firstId], [second, secondId]].map(([code, id]) => (id ? drivers.find(driver => driver.Driver.driverId === id && driver.Driver.code === code) : resolveDriverCode(drivers, code ?? ''))?.Driver.driverId)
    if (!ids.every(id => id && /^[a-z0-9_-]+$/i.test(id)) || ids[0] === ids[1]) return publicData({ race: null, qualifying: null })
    const [a, b] = ids as [string, string]

    const [raceResults, qualifyingResults] = await Promise.allSettled([
      getSeasonRaceResults(season), getSeasonQualifyingResults(season),
    ])
    const race = raceResults.status === 'fulfilled'
      ? comparePositions(racePositions(raceResults.value, a), racePositions(raceResults.value, b)) : null
    const qualifying = qualifyingResults.status === 'fulfilled'
      ? comparePositions(qualifyingPositions(qualifyingResults.value, a), qualifyingPositions(qualifyingResults.value, b)) : null
    const grid = raceResults.status === 'fulfilled'
      ? comparePositions(gridPositions(raceResults.value, a), gridPositions(raceResults.value, b)) : null

    if (!race && !qualifying) return NextResponse.json({ error: 'Comparison temporarily unavailable' }, { status: 502 })
    return publicData({ ...raceDataProvenance(season), race, qualifying, grid })
  } catch {
    return NextResponse.json({ error: 'Comparison temporarily unavailable' }, { status: 502 })
  }
}
