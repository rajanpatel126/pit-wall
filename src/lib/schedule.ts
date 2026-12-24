import { JOLPICA_BASE, upstreamJson } from '@/lib/upstream'
import { calendar2027, completePublishedSchedule } from '@/lib/schedule-2027'
import { validRaceDate } from '@/lib/race-time'
import type { JolpicaResponse, ScheduleResponse } from '@/types/jolpica'
import { hasHistorySeason, archiveAttribution } from '@/lib/history-source'
import { getHistorySeason } from '@/lib/history'

export async function getSchedule(season: number): Promise<ScheduleResponse> {
  if (hasHistorySeason(season)) {
    const { races } = await getHistorySeason(season)
    return { season, races: races.map(entry => entry.race), source: 'f1db-archive', attribution: archiveAttribution }
  }
  try {
    const data = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}.json?limit=100`)
    const races = data.MRData.RaceTable?.Races ?? []
    const total = Number(data.MRData.total)
    if (!Array.isArray(races) || races.length > 100 || typeof data.MRData.total !== 'string' || !/^\d+$/.test(data.MRData.total) || !Number.isInteger(total) || total !== races.length || races.some(race => !race || race.season !== String(season) || typeof race.round !== 'string' || !/^(?:[1-9]|[1-9][0-9])$/.test(race.round) || !validRaceDate(race.date) || typeof race.raceName !== 'string' || typeof race.Circuit?.circuitId !== 'string' || typeof race.Circuit?.circuitName !== 'string' || typeof race.Circuit?.Location?.country !== 'string' || typeof race.Circuit?.Location?.locality !== 'string')) throw new Error('Invalid schedule response')
    races.sort((a, b) => Number(a.round) - Number(b.round))
    if (new Set(races.map(race => race.round)).size !== races.length) throw new Error('Duplicate race rounds')
    if (season !== 2027) return { season, races, source: 'jolpica' }
    if (races.length) {
      const completed = races.map(completePublishedSchedule)
      return { season, races: completed, source: completed.some((race, index) => race !== races[index]) ? 'jolpica-with-published-times' : 'jolpica' }
    }
  } catch (error) {
    if (season !== 2027) throw error
  }
  return { season, races: calendar2027, source: 'published-calendar' }
}
