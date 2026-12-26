import type { CallSummary } from './call-store'

export interface CallHistory {
  history: { slug: string; choice: number; answered_at: string; challenge: string | null }[]
  newsletter?: string
  google: boolean
  signedIn: boolean
}

export async function callAction<T = CallSummary>(body: object): Promise<T> {
  const response = await fetch('/api/calls', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  })
  if (!response.ok) throw new Error('Calls unavailable')
  return response.json()
}

const temporaryCalls = new Map<string, number>()

export function localCall(slug: string, choice?: number) {
  const key = 'pit-wall-call:' + slug
  if (temporaryCalls.has(slug)) return temporaryCalls.get(slug)
  try {
    const stored = localStorage.getItem(key)
    if (stored === '0' || stored === '1') return Number(stored)
    if (choice !== undefined) {
      localStorage.setItem(key, String(choice))
      return choice
    }
  } catch {
    if (choice !== undefined && !temporaryCalls.has(slug)) temporaryCalls.set(slug, choice)
  }
  return temporaryCalls.get(slug)
}

export function challengeFromHash(hash: string) {
  return /^#challenge=([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/.exec(hash)?.[1]
}
