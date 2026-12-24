import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { LeagueSummary, LeagueMember, LeaguePick, Podium } from './league-types'

export type DbParameter = string | number | boolean | null
export interface DbQuery { query<T extends object>(statement: string, params?: DbParameter[]): Promise<T[]> }
export interface LeagueDatabase extends DbQuery { transaction<T>(work: (tx: DbQuery) => Promise<T>): Promise<T> }

export class LeagueError extends Error {
  readonly status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}

export const SESSION_AGE_SECONDS = 365 * 24 * 60 * 60
const tokenPattern = /^[A-Za-z0-9_-]{43}$/
const invitePattern = /^[A-Za-z0-9_-]{22}$/
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function hashSecret(value: string): string { return createHash('sha256').update(value).digest('hex') }
export function validLeagueId(value: unknown): value is string { return typeof value === 'string' && uuidPattern.test(value) }
export function validPodium(value: unknown): value is Podium { return Array.isArray(value) && value.length === 3 && value.every(code => typeof code === 'string' && /^[A-Z]{3}$/.test(code)) && new Set(value).size === 3 }

export function cleanName(value: unknown, max: number): string {
  if (typeof value !== 'string') throw new LeagueError('Name is required', 400)
  const name = value.trim()
  if (!name || [...name].length > max || /[\u0000-\u001f\u007f]/.test(name)) throw new LeagueError(`Use a name of 1–${max} characters`, 400)
  return name
}

export function scorePodium(pick: Podium, result: Podium): number {
  return pick.reduce((score, code, index) => score + (code === result[index] ? 3 : result.includes(code) ? 1 : 0), 0)
}

export async function limitMutation(db: DbQuery, bucket: string, max: number): Promise<void> {
  const start = new Date(Math.floor(Date.now() / 600_000) * 600_000).toISOString()
  await db.query('DELETE FROM pw_rate_limits WHERE window_start < now() - interval \'1 day\'')
  const rows = await db.query<{ actions: number }>(`INSERT INTO pw_rate_limits (bucket, window_start, actions) VALUES ($1, $2, 1)
    ON CONFLICT (bucket, window_start) DO UPDATE SET actions = LEAST(pw_rate_limits.actions + 1, $3 + 1) RETURNING actions`, [bucket, start, max])
  if (rows[0].actions > max) throw new LeagueError('Too many requests. Try again in a few minutes.', 429)
}

export async function tightenDeadlines(db: DbQuery, leagueId: string, rounds: { round: number; deadline: string }[]): Promise<void> {
  for (const round of rounds) {
    await db.query('UPDATE pw_rounds SET lock_at = LEAST(lock_at, $3::timestamptz) WHERE league_id = $1 AND round = $2 AND lock_at > $3::timestamptz', [leagueId, round.round, round.deadline])
  }
}

export async function validSession(db: DbQuery, token: string | undefined): Promise<string | null> {
  if (!token || !tokenPattern.test(token)) return null
  const hash = hashSecret(token)
  const rows = await db.query<{ token_hash: string }>('SELECT token_hash FROM pw_sessions WHERE token_hash = $1 AND expires_at > now()', [hash])
  return rows[0]?.token_hash ?? null
}

// Extend an active session when it enters its final 90 days. Expired tokens cannot be revived.
export async function renewSession(db: DbQuery, hash: string): Promise<boolean> {
  const rows = await db.query<{ token_hash: string }>(`UPDATE pw_sessions SET expires_at = now() + interval '365 days'
    WHERE token_hash = $1 AND expires_at > now() AND expires_at <= now() + interval '90 days' RETURNING token_hash`, [hash])
  return rows.length > 0
}

async function sessionForWrite(db: DbQuery, token: string | undefined): Promise<{ hash: string; token?: string }> {
  const existing = await validSession(db, token)
  if (existing) return { hash: existing }
  const fresh = randomBytes(32).toString('base64url')
  const hash = hashSecret(fresh)
  await db.query('INSERT INTO pw_sessions (token_hash, expires_at) VALUES ($1, now() + interval \'365 days\')', [hash])
  return { hash, token: fresh }
}

interface LeagueRow { id: string; name: string; season: number; owner: boolean; member_id: string; display_name: string }
function summary(row: LeagueRow): LeagueSummary { return { id: row.id, name: row.name, season: row.season, owner: row.owner, memberId: row.member_id, displayName: row.display_name } }

const memberSelection = 'SELECT l.id, l.name, l.season, (l.owner_hash = m.session_hash) AS owner, m.id AS member_id, m.display_name FROM pw_leagues l JOIN pw_members m ON m.league_id = l.id JOIN pw_sessions s ON s.token_hash = m.session_hash WHERE m.session_hash = $1 AND s.expires_at > now()'

export async function listLeagues(db: DbQuery, hash: string): Promise<LeagueSummary[]> {
  return (await db.query<LeagueRow>(`${memberSelection} ORDER BY l.created_at DESC`, [hash])).map(summary)
}

export async function getMembership(db: DbQuery, hash: string, leagueId: string): Promise<LeagueSummary> {
  const rows = await db.query<LeagueRow>(`${memberSelection} AND l.id = $2`, [hash, leagueId])
  if (!rows[0]) throw new LeagueError('League not found', 404)
  return summary(rows[0])
}

export async function createLeague(db: LeagueDatabase, token: string | undefined, name: string, displayName: string, season: number) {
  return db.transaction(async tx => {
    const session = await sessionForWrite(tx, token)
    await tx.query('SELECT token_hash FROM pw_sessions WHERE token_hash = $1 FOR UPDATE', [session.hash])
    const owned = await tx.query<{ count: string }>('SELECT count(*) AS count FROM pw_leagues WHERE owner_hash = $1', [session.hash])
    if (Number(owned[0].count) >= 5) throw new LeagueError('League creation limit reached', 429)
    const memberships = await tx.query<{ count: string }>('SELECT count(*) AS count FROM pw_members WHERE session_hash = $1', [session.hash])
    if (Number(memberships[0].count) >= 20) throw new LeagueError('League membership limit reached', 429)
    const id = randomUUID(), memberId = randomUUID(), invite = randomBytes(16).toString('base64url')
    await tx.query('INSERT INTO pw_leagues (id, name, season, owner_hash, invite_hash) VALUES ($1, $2, $3, $4, $5)', [id, name, season, session.hash, hashSecret(invite)])
    await tx.query('INSERT INTO pw_members (id, league_id, session_hash, display_name) VALUES ($1, $2, $3, $4)', [memberId, id, session.hash, displayName])
    return { leagueId: id, invite, token: session.token }
  })
}

export async function joinLeague(db: LeagueDatabase, token: string | undefined, invite: string, displayName: string) {
  if (!invitePattern.test(invite)) throw new LeagueError('Invalid invitation', 404)
  return db.transaction(async tx => {
    const leagues = await tx.query<{ id: string }>('SELECT id FROM pw_leagues WHERE invite_hash = $1 FOR UPDATE', [hashSecret(invite)])
    const league = leagues[0]
    if (!league) throw new LeagueError('Invalid invitation', 404)
    const session = await sessionForWrite(tx, token)
    const existing = await tx.query<{ id: string }>('SELECT id FROM pw_members WHERE league_id = $1 AND session_hash = $2', [league.id, session.hash])
    if (existing.length) return { leagueId: league.id, token: session.token }
    const members = await tx.query<{ count: string }>('SELECT count(*) AS count FROM pw_members WHERE league_id = $1', [league.id])
    if (Number(members[0].count) >= 50) throw new LeagueError('League is full', 409)
    await tx.query('SELECT token_hash FROM pw_sessions WHERE token_hash = $1 FOR UPDATE', [session.hash])
    const memberships = await tx.query<{ count: string }>('SELECT count(*) AS count FROM pw_members WHERE session_hash = $1', [session.hash])
    if (Number(memberships[0].count) >= 20) throw new LeagueError('League membership limit reached', 429)
    await tx.query('INSERT INTO pw_members (id, league_id, session_hash, display_name) VALUES ($1, $2, $3, $4)', [randomUUID(), league.id, session.hash, displayName])
    return { leagueId: league.id, token: session.token }
  })
}

export async function rotateInvite(db: DbQuery, hash: string, leagueId: string): Promise<string> {
  const invite = randomBytes(16).toString('base64url')
  const rows = await db.query<{ id: string }>('UPDATE pw_leagues SET invite_hash = $1 WHERE id = $2 AND owner_hash = $3 AND EXISTS (SELECT 1 FROM pw_sessions WHERE token_hash = $3 AND expires_at > now()) RETURNING id', [hashSecret(invite), leagueId, hash])
  if (!rows.length) throw new LeagueError('League not found or access denied', 404)
  return invite
}

export async function savePrediction(db: LeagueDatabase, hash: string, leagueId: string, round: number, deadline: string, podium: Podium): Promise<void> {
  if (!validPodium(podium) || !Number.isInteger(round) || round < 1 || round > 99 || !Number.isFinite(Date.parse(deadline))) throw new LeagueError('Invalid prediction', 400)
  const saved = await db.transaction(async tx => {
    const member = await getMembership(tx, hash, leagueId)
    await tx.query('INSERT INTO pw_rounds (league_id, round, lock_at) VALUES ($1, $2, $3) ON CONFLICT (league_id, round) DO UPDATE SET lock_at = LEAST(pw_rounds.lock_at, EXCLUDED.lock_at)', [leagueId, round, deadline])
    const rows = await tx.query<{ round: number }>(`INSERT INTO pw_predictions (league_id, member_id, round, first_code, second_code, third_code)
      SELECT $1, $2, $3, $4, $5, $6 WHERE EXISTS (SELECT 1 FROM pw_rounds WHERE league_id = $1 AND round = $3 AND lock_at > clock_timestamp())
      ON CONFLICT (league_id, member_id, round) DO UPDATE SET first_code = EXCLUDED.first_code, second_code = EXCLUDED.second_code, third_code = EXCLUDED.third_code, updated_at = clock_timestamp()
      WHERE EXISTS (SELECT 1 FROM pw_rounds WHERE league_id = $1 AND round = $3 AND lock_at > clock_timestamp()) RETURNING round`, [leagueId, member.memberId, round, ...podium])
    return rows.length > 0
  })
  if (!saved) throw new LeagueError('Predictions are locked for this race', 409)
}

export async function readLeague(db: DbQuery, hash: string, leagueId: string) {
  const league = await getMembership(db, hash, leagueId)
  const members = await db.query<{ id: string; display_name: string }>('SELECT id, display_name FROM pw_members WHERE league_id = $1 ORDER BY joined_at', [leagueId])
  const locks = await db.query<{ round: number; lock_at: Date | string }>('SELECT round, lock_at FROM pw_rounds WHERE league_id = $1', [leagueId])
  const rawPicks = await db.query<{ member_id: string; round: number; first_code: string; second_code: string; third_code: string }>(`SELECT p.member_id, p.round, p.first_code, p.second_code, p.third_code FROM pw_predictions p JOIN pw_rounds r ON r.league_id = p.league_id AND r.round = p.round WHERE p.league_id = $1 AND (p.member_id = $2 OR r.lock_at <= clock_timestamp())`, [leagueId, league.memberId])
  const picks: LeaguePick[] = rawPicks.map(row => ({ memberId: row.member_id, round: row.round, podium: [row.first_code, row.second_code, row.third_code] }))
  const safeMembers: LeagueMember[] = members.map(member => ({ id: member.id, displayName: member.display_name }))
  return { league, members: safeMembers, locks, picks }
}
