import { seasonRoute } from '@/lib/upstream'
import { getConstructorStandings, getDriverStandings } from '@/lib/standings'
import { currentSeason } from '@/lib/season'
import { raceDataProvenance } from '@/lib/history-source'

export const GET = seasonRoute(async season => {
  if (season > currentSeason()) return { season, drivers: [], constructors: [] }
  const [driverData, constructorData] = await Promise.allSettled([
    getDriverStandings(season), getConstructorStandings(season),
  ])
  if (driverData.status === 'rejected' && constructorData.status === 'rejected') throw new Error('Standings unavailable')
  return {
    season,
    ...raceDataProvenance(season),
    drivers: driverData.status === 'fulfilled' ? driverData.value : [],
    constructors: constructorData.status === 'fulfilled' ? constructorData.value : [],
    driversUnavailable: driverData.status === 'rejected',
    constructorsUnavailable: constructorData.status === 'rejected',
  }
})
