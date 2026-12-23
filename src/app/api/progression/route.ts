import { currentSeason } from '@/lib/season'
import { JOLPICA_BASE, seasonRoute, upstreamJson } from '@/lib/upstream'
import { buildProgression, type ScoredResult } from '@/lib/progression'
import type { JolpicaResponse, JolpicaResult } from '@/types/jolpica'

interface ResultPage {
  MRData: { total: string; limit: string; offset: string; RaceTable?: { Races: { round: string; Results?: JolpicaResult[]; SprintResults?: JolpicaResult[] }[] } }
}

async function readScores(season: number, kind: 'race' | 'sprint'): Promise<ScoredResult[]> {
  const endpoint = `${JOLPICA_BASE}/${season}/${kind === 'race' ? 'results' : 'sprint'}.json`
  const results: ScoredResult[] = []
  const limit = 100
  for (let offset = 0; offset < 2000;) {
    const data = await upstreamJson<ResultPage>(`${endpoint}?limit=${limit}&offset=${offset}`, 3600)
    const total = Number(data.MRData.total)
    if (!Number.isInteger(total) || total < 0 || total > 2000) throw new Error('Invalid result count')
    if (Number(data.MRData.offset) !== offset) throw new Error('Unexpected result page')
    const races = data.MRData.RaceTable?.Races ?? []
    const previousCount = results.length
    for (const race of races) {
      for (const result of (kind === 'race' ? race.Results : race.SprintResults) ?? []) {
        if (!result.Driver?.driverId || !Number.isFinite(Number(result.points))) throw new Error('Invalid result')
        results.push({ round: race.round, driverId: result.Driver.driverId, points: Number(result.points), kind })
      }
    }
    const received = results.length - previousCount
    if (offset + received >= total) return results
    if (!received) throw new Error('Incomplete results')
    offset += received
  }
  throw new Error('Result pagination limit exceeded')
}

export const GET = seasonRoute(async season => {
  if (season > currentSeason()) return { season, rounds: [], series: [] }
  const standingsData = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/driverStandings.json`)
  const standings = standingsData.MRData.StandingsTable?.StandingsLists[0]?.DriverStandings ?? []
  if (!standings.length) return { season, rounds: [], series: [] }
  const drivers = standings.slice(0, 8).map(standing => ({
    id: standing.Driver.driverId,
    code: standing.Driver.code || standing.Driver.familyName,
    name: `${standing.Driver.givenName} ${standing.Driver.familyName}`,
    constructorId: standing.Constructors.at(-1)?.constructorId,
    officialPoints: Number(standing.points),
  }))
  const races = await readScores(season, 'race')
  const sprints = season >= 2021 ? await readScores(season, 'sprint') : []
  return { season, ...buildProgression(drivers, [...races, ...sprints]) }
})
