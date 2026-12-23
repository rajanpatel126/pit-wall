import { JOLPICA_BASE, seasonRoute, upstreamJson } from '@/lib/upstream'
import type { JolpicaResponse } from '@/types/jolpica'
import { currentSeason } from '@/lib/season'

export const GET = seasonRoute(async season => {
  if (season > currentSeason()) return { season, drivers: [], constructors: [] }
  const [driverData, constructorData] = await Promise.all([
    upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/driverStandings.json`),
    upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/constructorStandings.json`),
  ])
  return {
    season,
    drivers: driverData.MRData.StandingsTable?.StandingsLists[0]?.DriverStandings ?? [],
    constructors: constructorData.MRData.StandingsTable?.StandingsLists[0]?.ConstructorStandings ?? [],
  }
})
