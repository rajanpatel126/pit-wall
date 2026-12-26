import { NextRequest, NextResponse } from 'next/server'
import { fanSession, sameOrigin } from '@/lib/fan-session'
import { publicNickname } from '@/lib/nickname'
import { mutationBucket } from '@/lib/league-store'
import { leagueDatabase, localLeagueMode } from '@/lib/league-database'
import { cleanName, createLeague, getMembership, hashSecret, joinLeague, LeagueError, limitMutation, listLeagues, readLeague, renewSession, rotateInvite, savePrediction, scorePodium, SESSION_AGE_SECONDS, tightenDeadlines, validLeagueId, validPodium, type DbQuery } from '@/lib/league-store'
import { enrollGlobal, removeMembership } from '@/lib/league-store'
import { currentSeason, parseSeason, seasonFinished } from '@/lib/season'
import { getSchedule } from '@/lib/schedule'
import { sessionStart } from '@/lib/race-time'
import { selectableDrivers } from '@/lib/teams'
import { readBoundedText } from '@/lib/bounded-response'
import type { JolpicaRace } from '@/types/jolpica'
import type { LeagueDetail, LeagueDriver, Podium } from '@/lib/league-types'
import { getDriverStandings } from '@/lib/standings'
import { getSeasonRaceResults } from '@/lib/season-results'

const COOKIE = 'pit-wall-league-session'

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

function fail(error: unknown) {
  if (error instanceof LeagueError) return json({ error: error.message }, error.status)
  return json({ error: 'Prediction leagues temporarily unavailable' }, 503)
}

async function withSession(request: NextRequest, db: DbQuery, body: object, token?: string) {
  const response = json(body)
  if (token) {
    // Session renewal is best effort after a successful action; database expiry remains authoritative.
    try { await renewSession(db, hashSecret(token)) } catch { /* A later authenticated request can renew the session. */ }
    response.cookies.set(COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: request.nextUrl.protocol === 'https:' || process.env.VERCEL === '1', path: '/', maxAge: SESSION_AGE_SECONDS })
  }
  return response
}

function deadline(race: JolpicaRace): string {
  const value = sessionStart(race.date, race.time) ?? `${race.weekendStart ?? race.date}T00:00:00Z`
  if (!Number.isFinite(Date.parse(value))) throw new LeagueError('Race deadline unavailable', 409)
  return new Date(value).toISOString()
}

async function competitionSchedule() {
  const year = currentSeason()
  const today = new Date().toISOString().slice(0, 10)
  const current = await getSchedule(year)
  if (!seasonFinished(current.races, today)) return current
  const next = await getSchedule(year + 1)
  return next.races.length ? next : current
}

async function eligibleDrivers(season: number): Promise<LeagueDriver[]> {
  const local = season === 2027 || season === 2026 ? selectableDrivers(season).map(driver => ({ code: driver.code, name: `${driver.firstName} ${driver.lastName}` })) : []
  if (season > currentSeason()) return local
  try {
    const standings = await getDriverStandings(season)
    const drivers = new Map(local.map(driver => [driver.code, driver]))
    for (const standing of standings) {
      const { code, givenName, familyName } = standing.Driver
      if (/^[A-Z]{3}$/.test(code) && !drivers.has(code)) drivers.set(code, { code, name: `${givenName} ${familyName}` })
    }
    return [...drivers.values()]
  } catch (error) {
    if (local.length) return local
    throw error
  }
}

async function officialPodiums(season: number): Promise<Map<number, Podium>> {
  const races = await getSeasonRaceResults(season)
  const rounds = races.map(race => [Number(race.round), [1, 2, 3].map(position => race.Results.find(result => Number(result.position) === position && /^\d+$/.test(result.positionText))?.Driver.code)] as const)
  const result = new Map<number, Podium>()
  for (const [round, podium] of rounds) if (validPodium(podium)) result.set(round, podium)
  return result
}

export async function GET(request: NextRequest) {
  try {
    const db = await leagueDatabase(request.nextUrl.hostname)
    if (!db) return json({ configured: false, leagues: [] })
    const { token, hash } = await fanSession(db, request)
    const leagueId = request.nextUrl.searchParams.get('league')
    if (!leagueId) return withSession(request, db, { configured: true, local: localLeagueMode(request.nextUrl.hostname), leagues: hash ? await listLeagues(db, hash) : [] }, hash ? token : undefined)
    if (!validLeagueId(leagueId)) return json({ error: 'Invalid league' }, 400)
    if (!hash) return json({ error: 'League not found' }, 404)
    const league = await getMembership(db, hash, leagueId)
    const [schedule, drivers] = await Promise.all([getSchedule(league.season), eligibleDrivers(league.season)])
    const oldLocks = await db.query<{ round: number; lock_at: Date | string }>('SELECT round, lock_at FROM pw_rounds WHERE league_id = $1', [leagueId])
    const earlierDeadlines = schedule.races.filter(race => oldLocks.some(lock => lock.round === Number(race.round) && new Date(lock.lock_at).getTime() > Date.parse(deadline(race)))).map(race => ({ round: Number(race.round), deadline: deadline(race) }))
    if (earlierDeadlines.length) await tightenDeadlines(db, leagueId, earlierDeadlines)
    const stored = await readLeague(db, hash, leagueId)
    const { picks, members } = stored
    const now = Date.now()
    const hasCompletedPrediction = picks.some(pick => schedule.races.some(race => {
      if (Number(race.round) !== pick.round) return false
      const start = sessionStart(race.date, race.time)
      return start ? Date.parse(start) <= now : race.date < new Date(now).toISOString().slice(0, 10)
    }))
    let scoringAvailable = true
    let podiums = new Map<number, Podium>()
    if (hasCompletedPrediction) {
      try { podiums = await officialPodiums(league.season) } catch { scoringAvailable = false }
    }
    const rounds = schedule.races.map(race => {
      const round = Number(race.round)
      const storedLock = stored.locks.find(lock => lock.round === round)
      const lockTime = Math.min(Date.parse(deadline(race)), storedLock ? Date.parse(storedLock.lock_at instanceof Date ? storedLock.lock_at.toISOString() : storedLock.lock_at) : Infinity)
      if (!Number.isFinite(lockTime)) throw new Error('Invalid deadline')
      return { round, name: race.raceName, date: race.date, deadline: new Date(lockTime).toISOString(), locked: lockTime <= now, hasResult: podiums.has(round) }
    })
    const lockedRounds = new Set(rounds.filter(round => round.locked).map(round => round.round))
    const totals = new Map(members.map(member => [member.id, { ...member, points: 0, scoredPicks: 0 }]))
    for (const pick of picks) {
      const entry = totals.get(pick.memberId)
      const result = podiums.get(pick.round)
      if (!entry || !result || !lockedRounds.has(pick.round)) continue
      entry.points += scorePodium(pick.podium, result)
      entry.scoredPicks++
    }
    const leaderboard = [...totals.values()].sort((a, b) => b.points - a.points || b.scoredPicks - a.scoredPicks || a.displayName.localeCompare(b.displayName))
    const detail: LeagueDetail = { league, members, rounds, drivers, picks: picks.filter(pick => pick.memberId === league.memberId || rounds.some(round => round.round === pick.round && round.locked)), leaderboard, scoringAvailable }
    return withSession(request, db, { configured: true, detail }, token)
  } catch (error) { return fail(error) }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return json({ error: 'Invalid request origin' }, 403)
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({ error: 'Expected JSON' }, 415)
  try {
    const db = await leagueDatabase(request.nextUrl.hostname)
    if (!db) return json({ error: 'Prediction leagues are not configured' }, 503)
    let value: unknown
    try { value = JSON.parse(await readBoundedText(request, 8192)) } catch { return json({ error: 'Invalid request body' }, 400) }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return json({ error: 'Invalid request body' }, 400)
    const body = value as Record<string, unknown>
    const { token, hash, accountHash } = await fanSession(db, request)
    if (body.action === 'enroll') {
      if (!hash) await limitMutation(db, hashSecret('enroll:' + mutationBucket(request)), 120)
      const schedule = await competitionSchedule()
      const result = await enrollGlobal(db, token, schedule.season, accountHash)
      const today = new Date().toISOString().slice(0, 10)
      const weekend = schedule.races.find(race => (race.weekendStart ?? race.FirstPractice?.date ?? race.date) <= today && today <= race.date)
      if (weekend) {
        await db.query('INSERT INTO pw_weekend_visits (session_hash, season, round) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [result.hash, schedule.season, Number(weekend.round)]).catch(() => {})
      }
      const leagues = (await listLeagues(db, result.hash)).filter(league => !league.global || league.id === result.leagueId)
      return withSession(request, db, { configured: true, local: localLeagueMode(request.nextUrl.hostname), leagueId: result.leagueId, leagues }, result.token ?? token)
    }
    await limitMutation(db, mutationBucket(request), 40)
    if (body.action === 'create') {
      const season = typeof body.season === 'number' ? parseSeason(String(body.season)) : null
      if (season === null || season < currentSeason()) return json({ error: 'Choose the current or upcoming season' }, 400)
      const name = cleanName(body.name, 60), displayName = cleanName(body.displayName, 40)
      const result = await createLeague(db, token, name, displayName, season, accountHash)
      return withSession(request, db, { leagueId: result.leagueId, invite: result.invite }, result.token ?? token)
    }
    if (body.action === 'join') {
      if (typeof body.invite !== 'string') return json({ error: 'Invitation required' }, 400)
      const result = await joinLeague(db, token, body.invite.trim(), cleanName(body.displayName, 40), accountHash)
      return withSession(request, db, { leagueId: result.leagueId }, result.token ?? token)
    }
    if (!hash || !validLeagueId(body.leagueId)) return json({ error: 'League not found' }, 404)
    if (body.action === 'nickname' || body.action === 'report') {
      const league = await getMembership(db, hash, body.leagueId)
      if (!league.global) return json({ error: 'PIT-League only' }, 403)
      if (body.action === 'nickname') {
        const name = publicNickname(body.name)
        await limitMutation(db, hashSecret('nickname:' + hash), 3)
        await db.query('UPDATE pw_members SET display_name = $1 WHERE league_id = $2 AND session_hash = $3', [name, league.id, hash])
      } else {
        if (!validLeagueId(body.memberId) || body.memberId === league.memberId) return json({ error: 'Invalid member' }, 400)
        await db.query(`INSERT INTO pw_name_reports (reporter, target, nickname)
          SELECT $1, id, display_name FROM pw_members WHERE league_id = $2 AND id = $3 ON CONFLICT DO NOTHING`, [league.memberId, league.id, body.memberId])
      }
      return withSession(request, db, { saved: true }, token)
    }
    if (body.action === 'delete' || body.action === 'leave') {
      await removeMembership(db, hash, body.leagueId, body.action, cleanName(body.confirmation, 60))
      return withSession(request, db, { removed: true }, token)
    }
    if (body.action === 'invite') return withSession(request, db, { invite: await rotateInvite(db, hash, body.leagueId) }, token)
    if (body.action === 'predict') {
      if (typeof body.round !== 'number' || !Number.isInteger(body.round) || !validPodium(body.podium)) return json({ error: 'Choose three different drivers and a valid race' }, 400)
      const league = await getMembership(db, hash, body.leagueId)
      const [schedule, drivers] = await Promise.all([getSchedule(league.season), eligibleDrivers(league.season)])
      const race = schedule.races.find(item => Number(item.round) === body.round)
      if (!race || !body.podium.every(code => drivers.some(driver => driver.code === code))) return json({ error: 'Invalid race or driver selection' }, 400)
      await savePrediction(db, hash, league.id, body.round, deadline(race), body.podium)
      return withSession(request, db, { saved: true }, token)
    }
    return json({ error: 'Unknown action' }, 400)
  } catch (error) { return fail(error) }
}
