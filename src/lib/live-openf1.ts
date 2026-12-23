import 'server-only'
import { readBoundedText } from './bounded-response'

let cachedToken: { value: string; expires: number } | null = null
let tokenRequest: Promise<string> | null = null

export function liveConfigured(): boolean {
  return Boolean(process.env.OPENF1_USERNAME && process.env.OPENF1_PASSWORD && process.env.OPENF1_LIVE_ENABLED === 'true')
}

async function authenticate(): Promise<string> {
  if (!liveConfigured()) throw new Error('Live data is not configured')
  if (cachedToken && cachedToken.expires > Date.now() + 60_000) return cachedToken.value
  if (tokenRequest) return tokenRequest
  tokenRequest = (async () => {
    const response = await fetch('https://api.openf1.org/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ username: process.env.OPENF1_USERNAME!, password: process.env.OPENF1_PASSWORD! }),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new Error('OpenF1 authentication failed')
    const data = JSON.parse(await readBoundedText(response, 16_384)) as { access_token?: unknown; expires_in?: unknown }
    if (typeof data.access_token !== 'string' || data.access_token.length > 8192 || !/^[\x21-\x7e]+$/.test(data.access_token)) throw new Error('Invalid token response')
    const seconds = typeof data.expires_in === 'number' && Number.isFinite(data.expires_in) ? Math.min(data.expires_in, 3600) : 3600
    cachedToken = { value: data.access_token, expires: Date.now() + seconds * 1000 }
    return cachedToken.value
  })()
  try { return await tokenRequest } finally { tokenRequest = null }
}

type LiveEndpoint = 'sessions' | 'position' | 'drivers' | 'intervals' | 'stints' | 'race_control' | 'laps'

export async function liveFetch<T>(endpoint: LiveEndpoint, session: number | 'latest', since?: string): Promise<T[]> {
  const token = await authenticate()
  const url = new URL(`https://api.openf1.org/v1/${endpoint}`)
  url.searchParams.set('session_key', String(session))
  if (since) url.searchParams.set('date>', since)
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10_000) })
  if (response.status === 401) cachedToken = null
  if (!response.ok) throw new Error('Live data unavailable')
  const value: unknown = JSON.parse(await readBoundedText(response, 4 * 1024 * 1024))
  if (!Array.isArray(value)) throw new Error('Invalid live response')
  return value as T[]
}
