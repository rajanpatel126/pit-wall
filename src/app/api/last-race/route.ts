import { JOLPICA_BASE, OPENF1_BASE, seasonRoute, upstreamJson } from '@/lib/upstream'
import type { JolpicaResponse } from '@/types/jolpica'
import type { OpenF1Session, OpenF1Stint, OpenF1Weather } from '@/types/openf1'
import { currentSeason } from '@/lib/season'

export const GET = seasonRoute(async season => {
  if (season > currentSeason()) return { season, race: null, weather: null, stints: [] }
  const data = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/last/results.json`)
  const race = data.MRData.RaceTable?.Races[0] ?? null
  let weather: OpenF1Weather | null = null
  let stints: OpenF1Stint[] = []

  if (race && season >= 2023) {
    try {
      const sessions = await upstreamJson<OpenF1Session[]>(`${OPENF1_BASE}/sessions?year=${season}&session_type=Race`)
      // Match the race's UTC date rather than the provider's independently latest session.
      const matches = sessions.filter(session => session.date_start?.slice(0, 10) === race.date)
      const session = matches.length === 1 ? matches[0] : undefined
      if (session && Number.isSafeInteger(session.session_key)) {
        const [weatherResult, stintResult] = await Promise.allSettled([
          upstreamJson<OpenF1Weather[]>(`${OPENF1_BASE}/weather?session_key=${session.session_key}`),
          upstreamJson<OpenF1Stint[]>(`${OPENF1_BASE}/stints?session_key=${session.session_key}`),
        ])
        if (weatherResult.status === 'fulfilled' && Array.isArray(weatherResult.value)) weather = weatherResult.value.at(-1) ?? null
        if (stintResult.status === 'fulfilled' && Array.isArray(stintResult.value)) stints = stintResult.value
      }
    } catch {
      // Race results have independent provenance; optional telemetry may be unavailable.
    }
  }

  return { season, race, weather, stints }
})
