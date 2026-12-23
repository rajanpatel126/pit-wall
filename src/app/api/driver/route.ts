import { NextResponse } from 'next/server'
import { JOLPICA_BASE, publicData, upstreamJson } from '@/lib/upstream'
import { currentSeason, parseSeason } from '@/lib/season'
import type { JolpicaResponse } from '@/types/jolpica'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const code = params.get('code')?.toUpperCase()
  if (season === null || !code || !/^[A-Z]{3}$/.test(code)) {
    return NextResponse.json({ error: 'Invalid season or driver code' }, { status: 400 })
  }
  try {
    const standings = season > currentSeason() ? null : await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/driverStandings.json`)
    const standing = standings?.MRData.StandingsTable?.StandingsLists[0]?.DriverStandings?.find(s => s.Driver.code === code)
    const driverId = standing?.Driver.driverId
    if (!driverId || !/^[a-z0-9_]+$/i.test(driverId)) {
      return publicData({ season, code, driverId: null, position: null, points: null, seasonWins: null, rounds: 0, careerWins: null, careerPoles: null, form: [] })
    }
    const [wins, poles, results] = await Promise.allSettled([
      upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/drivers/${driverId}/results/1.json?limit=1`, 86400),
      upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/drivers/${driverId}/qualifying/1.json?limit=1`, 86400),
      upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/drivers/${driverId}/results.json?limit=100`),
    ])
    const races = results.status === 'fulfilled' ? results.value.MRData.RaceTable?.Races ?? [] : []
    const form = races.slice(-5).map(race => {
      const result = race.Results?.[0]
      const finished = /^[0-9]+$/.test(result?.positionText ?? '')
      return { round: race.round, gp: race.raceName.replace(' Grand Prix', ' GP'), pos: finished ? Number(result.position) : null, dnf: !finished, pts: result ? Number(result.points) : null }
    })
    return publicData({ season, code, driverId, position: Number(standing.position), points: Number(standing.points), seasonWins: Number(standing.wins), rounds: results.status === 'fulfilled' ? races.length : null, careerWins: wins.status === 'fulfilled' ? Number(wins.value.MRData.total) : null, careerPoles: poles.status === 'fulfilled' ? Number(poles.value.MRData.total) : null, form })
  } catch {
    return NextResponse.json({ error: 'Driver data temporarily unavailable' }, { status: 502 })
  }
}
