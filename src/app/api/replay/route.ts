import { NextResponse } from 'next/server'
import { parseSeason } from '@/lib/season'
import { getSchedule } from '@/lib/schedule'
import { matchRaceSession } from '@/lib/openf1-session'
import { OPENF1_BASE, publicData, upstreamJson } from '@/lib/upstream'
import type { OpenF1Session, OpenF1Position } from '@/types/openf1'
import type { ReplayData, ReplayDriver, ReplayNotice } from '@/lib/replay'

interface RawDriver { driver_number: number; name_acronym?: string; full_name?: string; team_colour?: string }
interface RawNotice { date: string; message: string; category: string }

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const round = params.get('round')
  if (season === null || season < 2023 || !round || !/^(?:[1-9]|[1-9][0-9])$/.test(round)) return NextResponse.json({ error: 'Invalid season or round' }, { status: 400 })

  try {
    const schedule = await getSchedule(season)
    const race = schedule.races.find(item => item.round === round)
    if (!race) return NextResponse.json({ error: 'Race not found' }, { status: 404 })
    const sessions = await upstreamJson<OpenF1Session[]>(`${OPENF1_BASE}/sessions?year=${season}&session_type=Race`, 3600)
    const session = matchRaceSession(race, sessions)
    const end = session ? Date.parse(session.date_end) : NaN
    if (!session || !Number.isFinite(end) || end + 30 * 60_000 > Date.now()) return NextResponse.json({ error: 'Historical timing is not available for this race yet' }, { status: 409 })

    const key = session.session_key
    const [rawPositions, driverResult, controlResult] = await Promise.all([
      upstreamJson<OpenF1Position[]>(`${OPENF1_BASE}/position?session_key=${key}`, 86400),
      upstreamJson<RawDriver[]>(`${OPENF1_BASE}/drivers?session_key=${key}`, 86400).catch(() => []),
      upstreamJson<RawNotice[]>(`${OPENF1_BASE}/race_control?session_key=${key}`, 86400).catch(() => []),
    ])
    if (!Array.isArray(rawPositions) || rawPositions.length > 100_000) throw new Error('Invalid position stream')
    const positions = rawPositions.filter(item => item && item.session_key === key && Number.isInteger(item.driver_number) && item.driver_number > 0 && Number.isInteger(item.position) && item.position > 0 && item.position <= 100 && Number.isFinite(Date.parse(item.date)))
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    if (!positions.length) return NextResponse.json({ error: 'No recorded positions available' }, { status: 404 })
    const start = Date.parse(positions[0].date)
    const duration = Math.max(1, Math.ceil((Date.parse(positions.at(-1)!.date) - start) / 1000))
    const numbers = new Set(positions.map(item => item.driver_number))
    const drivers: ReplayDriver[] = [...numbers].map(number => {
      const info = Array.isArray(driverResult) ? driverResult.find(item => item.driver_number === number) : undefined
      return { number, code: typeof info?.name_acronym === 'string' ? info.name_acronym.slice(0, 8) : String(number), name: typeof info?.full_name === 'string' ? info.full_name.slice(0, 100) : `Car ${number}`, colour: typeof info?.team_colour === 'string' && /^[a-f0-9]{6}$/i.test(info.team_colour) ? `#${info.team_colour}` : '#FFFFFF' }
    })
    const notices: ReplayNotice[] = Array.isArray(controlResult) ? controlResult.filter(item => typeof item.message === 'string' && Number.isFinite(Date.parse(item.date))).map(item => ({
      time: (Date.parse(item.date) - start) / 1000, message: item.message.slice(0, 300), category: typeof item.category === 'string' ? item.category.slice(0, 30) : 'Race control',
    })).filter(item => item.time >= 0 && item.time <= duration).sort((a, b) => a.time - b.time) : []
    const data: ReplayData = { season, round, raceName: race.raceName, start: new Date(start).toISOString(), duration, drivers, events: positions.map(item => ({ time: (Date.parse(item.date) - start) / 1000, driver: item.driver_number, position: item.position })), notices }
    return publicData(data)
  } catch {
    return NextResponse.json({ error: 'Historical timing temporarily unavailable' }, { status: 502 })
  }
}
