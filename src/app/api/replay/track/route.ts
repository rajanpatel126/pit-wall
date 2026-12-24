import { NextResponse } from 'next/server'
import { getSchedule } from '@/lib/schedule'
import { parseSeason } from '@/lib/season'
import { matchRaceSession } from '@/lib/openf1-session'
import { OPENF1_BASE, upstreamJson } from '@/lib/upstream'
import { trackWindowSeconds, type ReplayLocations, type ReplayOutline, type TrackSample } from '@/lib/replay-track'
import type { OpenF1Session } from '@/types/openf1'

interface LocationSample { session_key: number; driver_number: number; date: string; x: number; y: number }
interface RaceLap { session_key: number; driver_number: number; lap_number: number; date_start: string; lap_duration: number; is_pit_out_lap: boolean }

const historicalCache = 86_400
const json = <T>(data: T) => NextResponse.json(data, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400' } })

async function locationSamples(key: number, start: number, end: number, deadline: AbortSignal, driver?: number): Promise<Array<TrackSample & { driver: number }>> {
  const params = new URLSearchParams({ session_key: String(key) })
  params.set('date>', new Date(start).toISOString())
  params.set('date<', new Date(end).toISOString())
  if (driver !== undefined) params.set('driver_number', String(driver))
  const rows = await upstreamJson<LocationSample[]>(`${OPENF1_BASE}/location?${params}`, historicalCache, deadline)
  if (!Array.isArray(rows) || rows.length > 25_000) throw new Error('Invalid location response')
  const samples: Array<TrackSample & { driver: number }> = []
  for (const row of rows) {
    if (!row || row.session_key !== key || !Number.isInteger(row.driver_number) || row.driver_number <= 0 || row.driver_number > 999 || (driver !== undefined && row.driver_number !== driver)) continue
    const time = Date.parse(row.date)
    if (!Number.isFinite(time) || time < start || time > end || !Number.isFinite(row.x) || !Number.isFinite(row.y) || Math.abs(row.x) > 1_000_000 || Math.abs(row.y) > 1_000_000) continue
    if (row.x === 0 && row.y === 0) continue
    samples.push(Object.assign([time, row.x, row.y] as TrackSample, { driver: row.driver_number }))
  }
  return samples.sort((a, b) => a[0] - b[0])
}

async function readOutline(session: OpenF1Session, deadline: AbortSignal): Promise<ReplayOutline> {
  const key = session.session_key
  const laps = await upstreamJson<RaceLap[]>(`${OPENF1_BASE}/laps?session_key=${key}&is_pit_out_lap=false`, historicalCache, deadline)
  if (!Array.isArray(laps) || laps.length > 10_000) throw new Error('Invalid lap response')
  const fastest = laps.filter(lap => lap && lap.session_key === key && lap.is_pit_out_lap === false && Number.isInteger(lap.driver_number) && lap.driver_number > 0 && lap.driver_number <= 999 && Number.isInteger(lap.lap_number) && lap.lap_number > 1 && lap.lap_duration >= 40 && lap.lap_duration <= 240 && Number.isFinite(Date.parse(lap.date_start)))
    .sort((a, b) => a.lap_duration - b.lap_duration)
  for (const lap of fastest.slice(0, 3)) {
    const start = Date.parse(lap.date_start)
    const end = start + Math.round(lap.lap_duration * 1000)
    if (start < Date.parse(session.date_start) - 600_000 || end > Date.parse(session.date_end) + 1_800_000) continue
    const samples = await locationSamples(key, start, end, deadline, lap.driver_number)
    if (samples.length < 60 || samples[0][0] - start > 3000 || end - samples.at(-1)![0] > 3000 || samples.some((sample, i) => i > 0 && sample[0] - samples[i - 1][0] > 3000)) continue
    const x = samples.map(sample => sample[1])
    const y = samples.map(sample => sample[2])
    const span = Math.hypot(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y))
    const last = samples.at(-1)!
    if (span < 200 || Math.hypot(samples[0][1] - last[1], samples[0][2] - last[2]) > span * 0.16) continue
    return { points: samples.map(([, xCoord, yCoord]) => [xCoord, yCoord]) }
  }
  return { points: [] }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const round = params.get('round')
  const mode = params.get('mode')
  const from = params.get('from')
  if (season === null || season < 2023 || !round || !/^[1-9]\d?$/.test(round) || (mode !== 'outline' && mode !== 'locations') || (mode === 'locations' && (!from || !/^\d{10}$/.test(from) || Number(from) % trackWindowSeconds !== 0))) {
    return NextResponse.json({ error: 'Invalid replay track request' }, { status: 400 })
  }

  try {
    const deadline = AbortSignal.timeout(22_000)
    const { races } = await getSchedule(season)
    const race = races.find(item => item.round === round)
    if (!race) return NextResponse.json({ error: 'Race not found' }, { status: 404 })
    const sessions = await upstreamJson<OpenF1Session[]>(`${OPENF1_BASE}/sessions?year=${season}&session_type=Race`, 3600, deadline)
    const session = Array.isArray(sessions) ? matchRaceSession(race, sessions) : null
    const end = session ? Date.parse(session.date_end) : NaN
    if (!session || !Number.isFinite(end) || end + 1_800_000 > Date.now()) return NextResponse.json({ error: 'Historical location data is unavailable for this race' }, { status: 404 })
    if (mode === 'outline') return json(await readOutline(session, deadline))

    const windowStart = Number(from) * 1000
    if (windowStart < Date.parse(session.date_start) - 3_600_000 || windowStart > end + 3_600_000) return NextResponse.json({ error: 'Time outside the replay session' }, { status: 400 })
    const samples = await locationSamples(session.session_key, windowStart - 2500, windowStart + trackWindowSeconds * 1000 + 2500, deadline)
    const cars: ReplayLocations['cars'] = {}
    for (const sample of samples) {
      const series = cars[sample.driver] ??= []
      const time = sample[0] - windowStart
      if (!series.length || time - series.at(-1)![0] >= 450) series.push([time, sample[1], sample[2]])
    }
    return json({ from: Number(from), cars } satisfies ReplayLocations)
  } catch {
    return NextResponse.json({ error: 'Replay location data temporarily unavailable' }, { status: 502 })
  }
}
