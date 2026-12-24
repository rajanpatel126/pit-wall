import { NextResponse } from 'next/server'
import { currentSeason, parseSeason } from '@/lib/season'
import { publicData } from '@/lib/upstream'
import { getRaceResult } from '@/lib/season-results'
import { raceDataProvenance } from '@/lib/history-source'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const round = params.get('round')
  if (season === null || !round || !/^(?:[1-9]|[1-9][0-9])$/.test(round)) {
    return NextResponse.json({ error: 'Invalid season or round' }, { status: 400 })
  }
  try {
    if (season > currentSeason()) return publicData({ season, round, race: null })
    const race = await getRaceResult(season, round)
    return publicData({ season, round, race, ...raceDataProvenance(season) })
  } catch {
    return NextResponse.json({ error: 'Race results temporarily unavailable' }, { status: 502 })
  }
}
