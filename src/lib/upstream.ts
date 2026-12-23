import { NextResponse } from 'next/server'
import { parseSeason } from './season'

export const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1'
export const OPENF1_BASE = 'https://api.openf1.org/v1'

export async function upstreamJson<T>(url: string, revalidate = 600): Promise<T> {
  const response = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error('Upstream request failed')
  return response.json() as Promise<T>
}

export function seasonRoute<T>(handler: (season: number, request: Request) => Promise<T>) {
  return async (request: Request) => {
    const season = parseSeason(new URL(request.url).searchParams.get('season'))
    if (season === null) return NextResponse.json({ error: 'Invalid season' }, { status: 400 })
    try {
      return NextResponse.json(await handler(season, request))
    } catch {
      return NextResponse.json({ error: 'Race data temporarily unavailable' }, { status: 502 })
    }
  }
}
