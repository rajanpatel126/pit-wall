import { NextResponse } from 'next/server'
import { publicData } from '@/lib/upstream'
import { parseSeason } from '@/lib/season'
import { getRaceResult, getRoundQualifyingResults, getRoundSprintResults } from '@/lib/season-results'

export async function GET(request: Request, { params }: { params: Promise<{ round: string }> }) {
  const { round } = await params
  const season = parseSeason(new URL(request.url).searchParams.get('season'))
  if (season === null || !/^(?:[1-9]|[1-9][0-9])$/.test(round)) {
    return NextResponse.json({ error: 'Invalid season or round' }, { status: 400 })
  }
  try {
    const [race, qualifying, sprint] = await Promise.allSettled([
      getRaceResult(season, round),
      getRoundQualifyingResults(season, round),
      getRoundSprintResults(season, round),
    ])
    return publicData({
      season,
      round,
      race: race.status === 'fulfilled' ? race.value : null,
      qualifying: qualifying.status === 'fulfilled' ? qualifying.value : [],
      sprint: sprint.status === 'fulfilled' ? sprint.value : [],
    })
  } catch {
    return NextResponse.json({ error: 'Race data temporarily unavailable' }, { status: 502 })
  }
}
