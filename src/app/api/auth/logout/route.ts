import { NextRequest, NextResponse } from 'next/server'
import { cookieOptions, loginCookie, privateJson, sameOrigin } from '@/lib/fan-session'
import { leagueDatabase } from '@/lib/league-database'
import { hashSecret } from '@/lib/league-store'

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return privateJson({ error: 'Invalid origin' }, 403)
  const login = request.cookies.get(loginCookie)?.value
  if (login) {
    try {
      const db = await leagueDatabase(request.nextUrl.hostname)
      if (!db) throw new Error()
      await db.query('UPDATE pw_logins SET expires_at = now() WHERE token_hash = $1', [hashSecret(login)])
    } catch { return privateJson({ error: 'Could not sign out. Please retry.' }, 503) }
  }
  const response = NextResponse.redirect(new URL('/moments', request.nextUrl.origin), 303)
  response.cookies.set(loginCookie, '', cookieOptions(request, 0))
  return response
}
