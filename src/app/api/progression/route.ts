import { currentSeason } from '@/lib/season'
import { seasonRoute } from '@/lib/upstream'
import { buildProgression, type ScoredResult } from '@/lib/progression'
import { getDriverStandings } from '@/lib/standings'
import { getSeasonRaceResults, getSeasonSprintResults } from '@/lib/season-results'

export const GET = seasonRoute(async season => {
  if (season > currentSeason()) return { season, rounds: [], series: [] }
  const standings = await getDriverStandings(season)
  if (!standings.length) return { season, rounds: [], series: [] }
  const drivers = standings.slice(0, 8).map(standing => ({
    id: standing.Driver.driverId,
    code: standing.Driver.code || standing.Driver.familyName,
    name: `${standing.Driver.givenName} ${standing.Driver.familyName}`,
    constructorId: standing.Constructors.at(-1)?.constructorId,
    officialPoints: Number(standing.points),
  }))
  const [raceResults, sprintResults] = await Promise.all([getSeasonRaceResults(season), getSeasonSprintResults(season)])
  const races: ScoredResult[] = raceResults.flatMap(race => race.Results.map(result => ({ round: race.round, driverId: result.Driver.driverId, points: Number(result.points), kind: 'race' })))
  const sprints: ScoredResult[] = sprintResults.flatMap(race => race.SprintResults.map(result => ({ round: race.round, driverId: result.Driver.driverId, points: Number(result.points), kind: 'sprint' })))
  return { season, ...buildProgression(drivers, [...races, ...sprints]) }
})
