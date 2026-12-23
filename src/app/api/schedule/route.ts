import { JOLPICA_BASE, seasonRoute, upstreamJson } from '@/lib/upstream'
import type { JolpicaResponse } from '@/types/jolpica'
import { calendar2027 } from '@/lib/schedule-2027'

export const GET = seasonRoute(async season => {
  try {
    const data = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}.json?limit=100`)
    const races = data.MRData.RaceTable?.Races ?? []
    if (races.length || season !== 2027) return { season, races, source: 'jolpica' }
  } catch (error) {
    if (season !== 2027) throw error
  }
  return { season, races: calendar2027, source: 'published-calendar' }
})
