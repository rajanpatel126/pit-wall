import { NextRequest } from 'next/server'
import { leagueDatabase } from '@/lib/league-database'
import { hashSecret, LeagueError, limitMutation, mutationBucket, sessionForWrite, SESSION_AGE_SECONDS, validLeagueId } from '@/lib/league-store'
import { browserCookie, cookieOptions, fanSession, googleEnabled, privateJson, sameOrigin } from '@/lib/fan-session'
import { compareCalls, createChallenge, history, markRevealed, recordCall } from '@/lib/call-store'
import { moments } from '@/lib/race-moments'
import { readBoundedText } from '@/lib/bounded-response'

export async function GET(request: NextRequest) {
  try {
    const db = await leagueDatabase(request.nextUrl.hostname)
    if (!db) return privateJson({ history: [], google: false, signedIn: false })
    const session = await fanSession(db, request)
    const newsletter = process.env.GHOST_SIGNUP_URL
    return privateJson({ history: session.hash ? await history(db, session.hash) : [], google: googleEnabled(), signedIn: Boolean(session.accountHash),
      newsletter: newsletter?.startsWith('https://') ? newsletter : undefined })
  } catch {
    return privateJson({ error: 'Call history unavailable' }, 503)
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return privateJson({ error: 'Invalid origin' }, 403)
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return privateJson({ error: 'Expected JSON' }, 415)
  let body: Record<string, unknown>
  try {
    body = JSON.parse(await readBoundedText(request, 2048))
    if (!body || !moments.some(moment => moment.slug === body.slug)) throw new Error()
  } catch {
    return privateJson({ error: 'Invalid moment' }, 400)
  }
  const slug = String(body.slug)
  try {
    const db = await leagueDatabase(request.nextUrl.hostname)
    if (!db) return privateJson({ error: 'Shared calls are offline' }, 503)
    const session = await fanSession(db, request)
    if (body.action === 'compare' && session.hash && validLeagueId(body.challenge)) {
      const challenge = await compareCalls(db, session.hash, slug, body.challenge)
      return challenge ? privateJson({ challenge }) : privateJson({ error: 'Challenge unavailable' }, 404)
    }
    if (body.action === 'reveal' && session.hash) {
      await markRevealed(db, session.hash, slug)
      return privateJson({ revealed: true })
    }
    await limitMutation(db, hashSecret('calls:' + mutationBucket(request)), 90)
    if (body.action === 'challenge' && session.hash) {
      const id = await createChallenge(db, session.hash, slug)
      return id ? privateJson({ id }) : privateJson({ error: 'Make your call first.' }, 409)
    }
    if (body.action !== 'answer' || (body.choice !== 0 && body.choice !== 1) ||
      (body.challenge !== undefined && !validLeagueId(body.challenge))) return privateJson({ error: 'Invalid call' }, 400)
    const visitor = await sessionForWrite(db, session.token, session.accountHash)
    const result = await recordCall(db, visitor.hash, slug, body.choice, validLeagueId(body.challenge) ? body.challenge : undefined)
    const response = privateJson(result)
    if (visitor.token) response.cookies.set(browserCookie, visitor.token, cookieOptions(request, SESSION_AGE_SECONDS))
    return response
  } catch (error) {
    if (error instanceof LeagueError) return privateJson({ error: error.message }, error.status)
    return privateJson({ error: 'Shared calls unavailable' }, 503)
  }
}
