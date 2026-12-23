import { OPENF1_BASE, seasonRoute, upstreamJson } from '@/lib/upstream'
import type { OpenF1Session } from '@/types/openf1'

export const GET = seasonRoute(async season => {
  if (season < 2023) return { season, session: null }
  const sessions = await upstreamJson<OpenF1Session[]>(`${OPENF1_BASE}/sessions?year=${season}&session_type=Race`, 60)
  const session = sessions.filter(s => Date.parse(s.date_start) <= Date.now()).sort((a, b) => Date.parse(b.date_start) - Date.parse(a.date_start))[0] ?? null
  return { season, session }
})
