import { NextResponse } from 'next/server'

const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1'

export async function GET() {
  const res = await fetch(`${JOLPICA_BASE}/2026.json`, {
    next: { revalidate: 600 },
  })
  const data = await res.json()
  const races = data?.MRData?.RaceTable?.Races ?? []

  return NextResponse.json({ races })
}
