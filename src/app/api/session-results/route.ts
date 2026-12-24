import { NextResponse } from 'next/server'
import { currentSeason, parseSeason } from '@/lib/season'
import { publicData } from '@/lib/upstream'
import { getRoundQualifyingResults, getRoundSprintResults } from '@/lib/season-results'
import { raceDataProvenance } from '@/lib/history-source'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const round = params.get('round')
  const session = params.get('session')
  if (season === null || !round || !/^[1-9]\d?$/.test(round) || (session !== 'qualifying' && session !== 'sprint')) return NextResponse.json({ error: 'Invalid season, round or session' }, { status: 400 })
  try {
    const results = season > currentSeason() ? [] : session === 'qualifying' ? await getRoundQualifyingResults(season, round) : await getRoundSprintResults(season, round)
    return publicData({ season, round, session, results, ...raceDataProvenance(season) })
  } catch {
    return NextResponse.json({ error: 'Session results temporarily unavailable' }, { status: 502 })
  }
}
