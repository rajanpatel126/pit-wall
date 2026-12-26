import { createHash, randomBytes } from 'node:crypto'
import { NextRequest } from 'next/server'
import { readBoundedText } from '@/lib/bounded-response'
import { googleEnabled } from '@/lib/fan-session'

export const flowCookie = 'pit-wall-google-flow'

export function authOrigin(request: NextRequest) {
  const origin = process.env.PIT_WALL_ORIGIN
  if (!origin || !googleEnabled() || request.nextUrl.origin !== origin) return null
  if (!origin.startsWith('https://') && !/^http:\/\/localhost:\d+$/.test(origin)) return null
  return origin
}

export function startGoogle(origin: string, path: string) {
  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  const target = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  target.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, response_type: 'code', scope: 'openid',
    redirect_uri: origin + '/api/auth/google/callback', state, code_challenge: challenge, code_challenge_method: 'S256',
  }).toString()
  return { target, flow: JSON.stringify({ state, verifier, path }) }
}

export async function googleSubject(origin: string, code: string, verifier: string) {
  const token = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: origin + '/api/auth/google/callback', code, code_verifier: verifier, grant_type: 'authorization_code',
    }),
  })
  if (!token.ok) throw new Error('Google sign-in failed')
  const { access_token } = JSON.parse(await readBoundedText(token, 16_384))
  if (typeof access_token !== 'string' || !access_token) throw new Error('Missing token')
  const user = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: 'Bearer ' + access_token }, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
  })
  if (!user.ok) throw new Error('Google user unavailable')
  const { sub } = JSON.parse(await readBoundedText(user, 8192))
  if (typeof sub !== 'string' || !sub || sub.length > 255) throw new Error('Invalid identity')
  return sub
}
