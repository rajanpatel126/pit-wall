import { NextResponse } from 'next/server'

const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1'
const OPENF1_BASE = 'https://api.openf1.org/v1'

export async function GET() {
  const resultsRes = await fetch(`${JOLPICA_BASE}/2026/last/results.json`, {
    next: { revalidate: 600 },
  })
  const resultsData = await resultsRes.json()
  const race = resultsData?.MRData?.RaceTable?.Races?.[0] ?? null

  let weather = null
  let stints = null

  if (race) {
    const [weatherRes, stintsRes] = await Promise.all([
      fetch(
        `${OPENF1_BASE}/weather?meeting_key=latest&session_key=latest`,
        { next: { revalidate: 600 } }
      ),
      fetch(
        `${OPENF1_BASE}/stints?session_key=latest`,
        { next: { revalidate: 600 } }
      ),
    ])
    const weatherData = await weatherRes.json()
    const stintsData = await stintsRes.json()
    weather = weatherData?.[weatherData.length - 1] ?? null
    stints = stintsData ?? []
  }

  return NextResponse.json({ race, weather, stints })
}
