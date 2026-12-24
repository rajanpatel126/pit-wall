import { OPENF1_BASE, seasonRoute, upstreamJson } from '@/lib/upstream'
import { getRaceResult } from '@/lib/season-results'
import type { OpenF1Session, OpenF1Stint, OpenF1Weather } from '@/types/openf1'
import { currentSeason } from '@/lib/season'
import { matchRaceSession } from '@/lib/openf1-session'
import { raceDataProvenance } from '@/lib/history-source'

export const GET = seasonRoute(async season => {
  if (season > currentSeason()) return { season, race: null, weather: null, stints: [] }
  const race = await getRaceResult(season, 'last')
  let weather: OpenF1Weather | null = null
  let stints: OpenF1Stint[] = []

  if (race && season >= 2023) {
    try {
      const sessions = await upstreamJson<OpenF1Session[]>(`${OPENF1_BASE}/sessions?year=${season}&session_type=Race`)
      // Match the race's UTC date rather than the provider's independently latest session.
      const session = matchRaceSession(race, sessions)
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

  return { season, race, weather, stints, ...raceDataProvenance(season) }
})
