import { NextResponse } from 'next/server'

const OPENF1_BASE = 'https://api.openf1.org/v1'

export async function GET() {
  const res = await fetch(`${OPENF1_BASE}/sessions?year=2026&session_type=Race`, {
    next: { revalidate: 60 },
  })
  const data = await res.json()
  const latest = data?.[data.length - 1] ?? null

  return NextResponse.json({ session: latest })
}
