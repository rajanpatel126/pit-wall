import { NextRequest, NextResponse } from 'next/server'
import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { leagueDatabase } from '@/lib/league-database'
import { cleanName, createLeague, getMembership, joinLeague, LeagueError, limitMutation, listLeagues, readLeague, rotateInvite, savePrediction, scorePodium, SESSION_AGE_SECONDS, tightenDeadlines, validLeagueId, validPodium, validSession } from '@/lib/league-store'
import { currentSeason, parseSeason } from '@/lib/season'
import { getSchedule } from '@/lib/schedule'
import { sessionStart } from '@/lib/race-time'
import { selectableDrivers } from '@/lib/teams'
import { JOLPICA_BASE, upstreamJson } from '@/lib/upstream'
import { readBoundedText } from '@/lib/bounded-response'
import type { JolpicaRace, JolpicaResponse } from '@/types/jolpica'
import type { LeagueDetail, LeagueDriver, Podium } from '@/lib/league-types'

const COOKIE = 'pit-wall-league-session'

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

function fail(error: unknown) {
  if (error instanceof LeagueError) return json({ error: error.message }, error.status)
  return json({ error: 'Prediction leagues temporarily unavailable' }, 503)
}

function mutationBucket(request: NextRequest): string {
  // Vercel overwrites this header at its edge; do not trust forwarded IPs on other hosts.
  const ip = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() : undefined
  return createHmac('sha256', process.env.DATABASE_URL!).update(ip && isIP(ip) ? ip : 'shared-local-bucket').digest('hex')
}

function withSession(request: NextRequest, body: object, token?: string) {
  const response = json(body)
  if (token) response.cookies.set(COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: request.nextUrl.protocol === 'https:' || process.env.VERCEL === '1', path: '/', maxAge: SESSION_AGE_SECONDS })
  return response
}

function deadline(race: JolpicaRace): string {
  const value = sessionStart(race.date, race.time) ?? `${race.weekendStart ?? race.date}T00:00:00Z`
  if (!Number.isFinite(Date.parse(value))) throw new LeagueError('Race deadline unavailable', 409)
  return new Date(value).toISOString()
}

async function eligibleDrivers(season: number): Promise<LeagueDriver[]> {
  if (season === 2027 || season === 2026) {
    return selectableDrivers(season).map(driver => ({ code: driver.code, name: `${driver.firstName} ${driver.lastName}` }))
  }
  const data = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/driverStandings.json`)
  return (data.MRData.StandingsTable?.StandingsLists[0]?.DriverStandings ?? []).filter(driver => /^[A-Z]{3}$/.test(driver.Driver.code)).map(driver => ({ code: driver.Driver.code, name: `${driver.Driver.givenName} ${driver.Driver.familyName}` }))
}

async function officialPodiums(season: number): Promise<Map<number, Podium>> {
  const pages = await Promise.all([1, 2, 3].map(position => upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/results/${position}.json`, 3600)))
  const rounds = new Map<number, (string | undefined)[]>()
  for (const [index, page] of pages.entries()) {
    for (const race of page.MRData.RaceTable?.Races ?? []) {
      if (race.season !== String(season)) continue
      const row = race.Results?.find(result => result.position === String(index + 1))
      const code = row?.Driver.code
      if (!code || !/^[A-Z]{3}$/.test(code)) continue
      const podium = rounds.get(Number(race.round)) ?? [undefined, undefined, undefined]
      podium[index] = code
      rounds.set(Number(race.round), podium)
    }
  }
  return new Map([...rounds].filter((entry): entry is [number, Podium] => validPodium(entry[1])))
}

export async function GET(request: NextRequest) {
  try {
    const db = leagueDatabase()
    if (!db) return json({ configured: false, leagues: [] })
    const hash = await validSession(db, request.cookies.get(COOKIE)?.value)
    const leagueId = request.nextUrl.searchParams.get('league')
    if (!leagueId) return json({ configured: true, leagues: hash ? await listLeagues(db, hash) : [] })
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
    const hasCompletedPrediction = picks.some(pick => schedule.races.some(race => Number(race.round) === pick.round && race.date < new Date(now).toISOString().slice(0, 10)))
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
    const leaderboard = members.map(member => {
      const scored = picks.filter(pick => pick.memberId === member.id && podiums.has(pick.round) && rounds.some(round => round.round === pick.round && round.locked))
      return { ...member, points: scored.reduce((sum, pick) => sum + scorePodium(pick.podium, podiums.get(pick.round)!), 0), scoredPicks: scored.length }
    }).sort((a, b) => b.points - a.points || b.scoredPicks - a.scoredPicks || a.displayName.localeCompare(b.displayName))
    const detail: LeagueDetail = { league, members, rounds, drivers, picks: picks.filter(pick => pick.memberId === league.memberId || rounds.some(round => round.round === pick.round && round.locked)), leaderboard, scoringAvailable }
    return json({ configured: true, detail })
  } catch (error) { return fail(error) }
}

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) return json({ error: 'Invalid request origin' }, 403)
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({ error: 'Expected JSON' }, 415)
  try {
    const db = leagueDatabase()
    if (!db) return json({ error: 'Prediction leagues are not configured' }, 503)
    let value: unknown
    try { value = JSON.parse(await readBoundedText(request, 8192)) } catch { return json({ error: 'Invalid request body' }, 400) }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return json({ error: 'Invalid request body' }, 400)
    const body = value as Record<string, unknown>
    await limitMutation(db, mutationBucket(request), 40)
    const token = request.cookies.get(COOKIE)?.value
    if (body.action === 'create') {
      const season = typeof body.season === 'number' ? parseSeason(String(body.season)) : null
      if (season === null || season < currentSeason()) return json({ error: 'Choose the current or upcoming season' }, 400)
      const name = cleanName(body.name, 60), displayName = cleanName(body.displayName, 40)
      const result = await createLeague(db, token, name, displayName, season)
      return withSession(request, { leagueId: result.leagueId, invite: result.invite }, result.token)
    }
    if (body.action === 'join') {
      if (typeof body.invite !== 'string') return json({ error: 'Invitation required' }, 400)
      const result = await joinLeague(db, token, body.invite.trim(), cleanName(body.displayName, 40))
      return withSession(request, { leagueId: result.leagueId }, result.token)
    }
    const hash = await validSession(db, token)
    if (!hash || !validLeagueId(body.leagueId)) return json({ error: 'League not found' }, 404)
    if (body.action === 'invite') return json({ invite: await rotateInvite(db, hash, body.leagueId) })
    if (body.action === 'predict') {
      if (typeof body.round !== 'number' || !Number.isInteger(body.round) || !validPodium(body.podium)) return json({ error: 'Choose three different drivers and a valid race' }, 400)
      const league = await getMembership(db, hash, body.leagueId)
      const [schedule, drivers] = await Promise.all([getSchedule(league.season), eligibleDrivers(league.season)])
      const race = schedule.races.find(item => Number(item.round) === body.round)
      if (!race || !body.podium.every(code => drivers.some(driver => driver.code === code))) return json({ error: 'Invalid race or driver selection' }, 400)
      await savePrediction(db, hash, league.id, body.round, deadline(race), body.podium)
      return json({ saved: true })
    }
    return json({ error: 'Unknown action' }, 400)
  } catch (error) { return fail(error) }
}
