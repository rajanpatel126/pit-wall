import { NextResponse } from 'next/server'
import { JOLPICA_BASE, publicData, upstreamJson } from '@/lib/upstream'
import { currentSeason, parseSeason } from '@/lib/season'
import type { JolpicaResponse } from '@/types/jolpica'
import { getDriverStandings } from '@/lib/standings'
import { getSeasonRaceResults } from '@/lib/season-results'
import { raceDataProvenance } from '@/lib/history-source'
import { resolveDriverCode } from '@/lib/teams'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const code = params.get('code')?.toUpperCase()
  if (season === null || !code || !/^[A-Z]{3}$/.test(code)) {
    return NextResponse.json({ error: 'Invalid season or driver code' }, { status: 400 })
  }
  try {
    const provenance = raceDataProvenance(season)
    const archived = provenance.source === 'f1db-archive'
    const standings = season > currentSeason() ? [] : await getDriverStandings(season)
    const standing = resolveDriverCode(standings, code)
    const driverId = standing?.Driver.driverId
    if (!driverId || !/^[a-z0-9_-]+$/i.test(driverId)) {
      return publicData({ season, ...provenance, code, driverId: null, position: null, points: null, seasonWins: null, rounds: 0, careerWins: null, careerPoles: null, raceNumber: null, constructorName: null, form: [] })
    }
    const [wins, poles, results] = await Promise.allSettled([
      archived ? Promise.resolve(null) : upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/drivers/${driverId}/results/1.json?limit=1`, 86400),
      archived ? Promise.resolve(null) : upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/drivers/${driverId}/qualifying/1.json?limit=1`, 86400),
      getSeasonRaceResults(season),
    ])
    const full = params.get('full') === 'true'
    const races = results.status === 'fulfilled' ? results.value.filter(race => race.Results.some(result => result.Driver.driverId === driverId)) : []
    const formRaces = full ? races : races.slice(-5)
    const form = formRaces.map(race => {
      const entries = race.Results.filter(result => result.Driver.driverId === driverId)
      const result = entries.find(entry => /^\d+$/.test(entry.positionText)) ?? entries[0]
      const finished = /^[0-9]+$/.test(result?.positionText ?? '')
      const status = result?.status ?? ''
      const label = finished ? null : result?.positionText === 'DNF' || result?.positionText === 'R' ? 'DNF' : result?.positionText === 'DSQ' || /disqualif|excluded/i.test(status) ? 'DSQ' : result?.positionText === 'DNS' || /did not start|withdraw/i.test(status) ? 'DNS' : result?.positionText === 'DNQ' || /did not qualify/i.test(status) ? 'DNQ' : 'NC'
      const awarded = entries.filter(entry => entry.points !== null).map(entry => Number(entry.points))
      return { round: race.round, gp: race.raceName.replace(' Grand Prix', ' GP'), pos: finished && result ? Number(result.position) : null, dnf: !finished, statusLabel: label, pts: awarded.length ? awarded.reduce((sum, points) => sum + points, 0) : null }
    })
    const recentResult = races.at(-1)?.Results.find(result => result.Driver.driverId === driverId)
    const raceNumber = recentResult && /^\d{1,3}$/.test(recentResult.number) ? recentResult.number : null
    const careerCount = (value: PromiseSettledResult<JolpicaResponse | null>) => {
      const total = value.status === 'fulfilled' ? value.value?.MRData?.total : undefined
      return typeof total === 'string' && /^\d+$/.test(total) && Number.isSafeInteger(Number(total)) ? Number(total) : null
    }
    return publicData({ season, ...provenance, code, driverId, position: Number(standing.position), points: Number(standing.points), seasonWins: Number(standing.wins), rounds: results.status === 'fulfilled' ? races.length : null, careerWins: archived ? standing.Driver.careerWins ?? null : careerCount(wins), careerPoles: archived ? standing.Driver.careerPoles ?? null : careerCount(poles), raceNumber, constructorName: recentResult?.Constructor.name ?? standing.Constructors.at(-1)?.name ?? null, form })
  } catch {
    return NextResponse.json({ error: 'Driver data temporarily unavailable' }, { status: 502 })
  }
}
