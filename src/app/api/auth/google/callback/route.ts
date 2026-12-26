import { NextRequest, NextResponse } from 'next/server'
import { authOrigin, flowCookie, googleSubject } from '@/lib/google-auth'
import { browserCookie, cookieOptions, loginCookie, loginDays, privateJson, signIn } from '@/lib/fan-session'
import { leagueDatabase } from '@/lib/league-database'
import { moments } from '@/lib/race-moments'

export async function GET(request: NextRequest) {
  const origin = authOrigin(request)
  if (!origin) return privateJson({ error: 'Sign-in unavailable' }, 503)
  let redirect = '/moments?login=failed'
  let login: string | undefined
  try {
    const flow = JSON.parse(request.cookies.get(flowCookie)?.value ?? '{}')
    const code = request.nextUrl.searchParams.get('code')
    if (!code || !flow.state || request.nextUrl.searchParams.get('state') !== flow.state || !flow.verifier) throw new Error()
    const db = await leagueDatabase(request.nextUrl.hostname)
    if (!db) throw new Error()
    const subject = await googleSubject(origin, code, flow.verifier)
    login = await signIn(db, subject, request.cookies.get(browserCookie)?.value)
    redirect = moments.some(item => '/moments/' + item.slug === flow.path) ? flow.path : '/moments'
  } catch {
    // OAuth errors can contain credentials. Only return a generic failure.
  }
  const response = NextResponse.redirect(new URL(redirect, origin), 303)
  response.headers.set('Cache-Control', 'private, no-store')
  response.headers.set('Referrer-Policy', 'no-referrer')
  response.cookies.set(flowCookie, '', cookieOptions(request, 0))
  if (login) {
    response.cookies.set(browserCookie, '', cookieOptions(request, 0))
    response.cookies.set(loginCookie, login, cookieOptions(request, loginDays * 86400))
  }
  return response
}
