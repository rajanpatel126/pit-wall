import { NextResponse } from 'next/server'

const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1'

export async function GET() {
  const [driversRes, constructorsRes] = await Promise.all([
    fetch(`${JOLPICA_BASE}/2026/driverStandings.json`, {
      next: { revalidate: 600 },
    }),
    fetch(`${JOLPICA_BASE}/2026/constructorStandings.json`, {
      next: { revalidate: 600 },
    }),
  ])

  const [driversData, constructorsData] = await Promise.all([
    driversRes.json(),
    constructorsRes.json(),
  ])

  const drivers =
    driversData?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? []
  const constructors =
    constructorsData?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? []

  return NextResponse.json({ drivers, constructors })
}
