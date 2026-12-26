import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { hashSecret, LeagueError, sessionForWrite, validSession, type DbQuery, type LeagueDatabase } from '@/lib/league-store'

export const browserCookie = 'pit-wall-league-session'
export const loginCookie = 'pit-wall-login'
export const loginDays = 30

export function googleEnabled() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.PIT_WALL_ORIGIN)
}

export function cookieOptions(request: NextRequest, maxAge: number) {
  return { httpOnly: true, sameSite: 'lax' as const, secure: request.nextUrl.protocol === 'https:' || process.env.VERCEL === '1', path: '/', maxAge }
}

export async function fanSession(db: DbQuery, request: NextRequest) {
  const token = request.cookies.get(browserCookie)?.value
  const login = request.cookies.get(loginCookie)?.value
  if (login && googleEnabled()) {
    const rows = await db.query<{ session_hash: string }>(`SELECT a.session_hash FROM pw_accounts a JOIN pw_logins l USING (subject_hash)
      WHERE l.token_hash = $1 AND l.expires_at > now()`, [hashSecret(login)])
    if (rows[0]) return { hash: rows[0].session_hash, accountHash: rows[0].session_hash, token: undefined }
  }
  return { hash: await validSession(db, token), accountHash: undefined, token }
}

export async function signIn(db: LeagueDatabase, subject: string, browserToken?: string) {
  const key = hashSecret('google:' + subject)
  return db.transaction(async tx => {
    const [account] = await tx.query<{ session_hash: string }>('SELECT session_hash FROM pw_accounts WHERE subject_hash = $1', [key])
    if (!account) {
      const session = await sessionForWrite(tx, browserToken)
      const linked = await tx.query('INSERT INTO pw_accounts (subject_hash, session_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING subject_hash', [key, session.hash])
      if (!linked.length) throw new LeagueError('Sign out before linking another account.', 409)
    }
    const login = randomBytes(32).toString('base64url')
    await tx.query("INSERT INTO pw_logins (token_hash, subject_hash, expires_at) VALUES ($1, $2, now() + interval '30 days')", [hashSecret(login), key])
    await tx.query("UPDATE pw_sessions SET expires_at = now() + interval '365 days' WHERE token_hash = (SELECT session_hash FROM pw_accounts WHERE subject_hash = $1)", [key])
    return login
  })
}

export function privateJson(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export function sameOrigin(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const local = process.env.VERCEL !== '1' && request.nextUrl.hostname === 'localhost' &&
    /^(?:127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)
  return request.headers.get('origin') === (local ? request.nextUrl.protocol + '//' + host : request.nextUrl.origin)
}
