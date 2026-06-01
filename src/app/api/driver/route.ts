import { NextResponse } from 'next/server'

const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1'
const SEASON = '2026'

// GET /api/driver?code=VER
// Combines this-season standing + form with all-time career numbers.
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get('code')?.toUpperCase()
  if (!code) {
    return NextResponse.json({ error: 'code required' }, { status: 400 })
  }

  // 1. Standing this season (gives us driverId, position, points, season wins)
  const standingsRes = await fetch(`${JOLPICA_BASE}/${SEASON}/driverStandings.json`, {
    next: { revalidate: 600 },
  })
  const standingsData = await standingsRes.json()
  const standings: any[] =
    standingsData?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? []

  const standing = standings.find((s) => s.Driver?.code === code)
  const driverId: string | undefined = standing?.Driver?.driverId

  if (!driverId) {
    // Driver hasn't scored / not in standings yet — return shell so UI can degrade.
    return NextResponse.json({
      code,
      driverId: null,
      position: null,
      points: null,
      seasonWins: null,
      rounds: 0,
      careerWins: null,
      careerPoles: null,
      form: [],
    })
  }

  // 2. Career wins, career poles, season results — in parallel
  const [careerWinsRes, careerPolesRes, seasonRes] = await Promise.all([
    fetch(`${JOLPICA_BASE}/drivers/${driverId}/results/1.json?limit=1`, {
      next: { revalidate: 86400 },
    }),
    fetch(`${JOLPICA_BASE}/drivers/${driverId}/qualifying/1.json?limit=1`, {
      next: { revalidate: 86400 },
    }),
    fetch(`${JOLPICA_BASE}/${SEASON}/drivers/${driverId}/results.json?limit=100`, {
      next: { revalidate: 600 },
    }),
  ])

  const [careerWinsData, careerPolesData, seasonData] = await Promise.all([
    careerWinsRes.json(),
    careerPolesRes.json(),
    seasonRes.json(),
  ])

  const careerWins = Number(careerWinsData?.MRData?.total ?? 0)
  const careerPoles = Number(careerPolesData?.MRData?.total ?? 0)

  const races: any[] = seasonData?.MRData?.RaceTable?.Races ?? []

  // Last 5 races, most recent last (matches the left-to-right "recent form" strip)
  const form = races.slice(-5).map((race) => {
    const r = race.Results?.[0]
    const finished = /^[0-9]+$/.test(r?.positionText ?? '')
    return {
      round: race.round,
      gp: (race.raceName ?? '').replace(' Grand Prix', ' GP'),
      pos: finished ? Number(r.position) : null,
      dnf: !finished,
      pts: Number(r?.points ?? 0),
    }
  })

  return NextResponse.json({
    code,
    driverId,
    position: standing?.position ? Number(standing.position) : null,
    points: standing?.points ? Number(standing.points) : null,
    seasonWins: standing?.wins != null ? Number(standing.wins) : null,
    rounds: races.length,
    careerWins,
    careerPoles,
    form,
  })
}
