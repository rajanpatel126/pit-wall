import type { OpenF1Session } from '@/types/openf1'
import type { JolpicaRace } from '@/types/jolpica'

export function matchRaceSession(race: JolpicaRace, sessions: OpenF1Session[]): OpenF1Session | null {
  const matches = sessions.filter(session => {
    const start = Date.parse(session.date_start)
    return session.year === Number(race.season) && session.session_type === 'Race' && session.session_name === 'Race' && Number.isFinite(start) && new Date(start).toISOString().slice(0, 10) === race.date && Number.isSafeInteger(session.session_key) && session.session_key > 0
  })
  return matches.length === 1 ? matches[0] : null
}
