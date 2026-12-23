import { JOLPICA_BASE, seasonRoute, upstreamJson } from '@/lib/upstream'
import type { JolpicaResponse } from '@/types/jolpica'

export const GET = seasonRoute(async season => {
  const [driverData, constructorData] = await Promise.all([
    upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/driverStandings.json?limit=100`),
    upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/constructorStandings.json?limit=100`),
  ])
  return {
    season,
    drivers: driverData.MRData.StandingsTable?.StandingsLists[0]?.DriverStandings ?? [],
    constructors: constructorData.MRData.StandingsTable?.StandingsLists[0]?.ConstructorStandings ?? [],
  }
})
