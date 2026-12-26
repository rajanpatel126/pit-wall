import { NextRequest } from 'next/server'
import { leagueDatabase } from '@/lib/league-database'
import { fanSession, privateJson, sameOrigin } from '@/lib/fan-session'
import { getSchedule } from '@/lib/schedule'
import { sessionStart } from '@/lib/race-time'
import { currentSeason } from '@/lib/season'
import { DRIVERS } from '@/lib/teams'
import { readBoundedText } from '@/lib/bounded-response'
import { hashSecret, limitMutation, mutationBucket } from '@/lib/league-store'

export async function GET(request: NextRequest) {
  try {
    const db = await leagueDatabase(request.nextUrl.hostname)
    if (!db) return privateJson({ calls: [] })
    const { hash } = await fanSession(db, request)
    const calls = hash ? await db.query(`SELECT season, round, driver, podium FROM pw_weekend_calls
      WHERE session_hash = $1 ORDER BY season DESC, round DESC LIMIT 48`, [hash]) : []
    return privateJson({ calls })
  } catch { return privateJson({ error: 'Weekend calls unavailable' }, 503) }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return privateJson({ error: 'Invalid origin' }, 403)
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return privateJson({ error: 'Expected JSON' }, 415)
  let body: Record<string, unknown>
  try {
    body = JSON.parse(await readBoundedText(request, 1024))
    if (!body || !Number.isInteger(body.season) || !Number.isInteger(body.round) ||
      typeof body.podium !== 'boolean' || !DRIVERS.some(driver => driver.code === body.driver)) throw new Error()
  } catch { return privateJson({ error: 'Invalid weekend call' }, 400) }
  const season = Number(body.season)
  const round = Number(body.round)
  if (season < currentSeason() || season > currentSeason() + 1) return privateJson({ error: 'Invalid season' }, 400)
  try {
    const db = await leagueDatabase(request.nextUrl.hostname)
    if (!db) return privateJson({ error: 'Weekend calls unavailable' }, 503)
    const { hash } = await fanSession(db, request)
    if (!hash) return privateJson({ error: 'Refresh to join the weekend.' }, 401)
    await limitMutation(db, hashSecret('weekend:' + mutationBucket(request)), 40)
    const schedule = await getSchedule(season)
    const race = schedule.races.find(item => Number(item.round) === round)
    const deadline = race && sessionStart(race.date, race.time)
    if (!deadline) return privateJson({ error: 'Race start unavailable' }, 409)
    const rows = await db.query(`INSERT INTO pw_weekend_calls (session_hash, season, round, driver, podium)
      SELECT $1, $2, $3, $4, $5 WHERE clock_timestamp() < $6::timestamptz
      ON CONFLICT DO NOTHING RETURNING round`, [hash, season, round, String(body.driver), body.podium, deadline])
    if (!rows.length) return privateJson({ error: 'Already answered or race started.' }, 409)
    return privateJson({ saved: true })
  } catch { return privateJson({ error: 'Weekend calls unavailable' }, 503) }
}
