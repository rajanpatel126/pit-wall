import { NextResponse } from 'next/server'
import { parseSeason } from '@/lib/season'
import { getSchedule } from '@/lib/schedule'
import { matchRaceSession } from '@/lib/openf1-session'
import { getRaceResult } from '@/lib/season-results'
import { OPENF1_BASE, publicData, upstreamJson } from '@/lib/upstream'
import type { OpenF1Session, OpenF1Position } from '@/types/openf1'
import type { ReplayData, ReplayDriver, ReplayNotice, ReplayOutcome, ReplayStatus } from '@/lib/replay'

interface RawDriver { driver_number: number; name_acronym?: string; full_name?: string; team_colour?: string }
interface RawNotice { date: string; message: string; category: string; driver_number?: number }
interface RawOutcome { session_key: number; driver_number: number; dnf?: boolean; dns?: boolean; dsq?: boolean }
interface RawLap { session_key: number; driver_number: number; lap_number: number; date_start: string; lap_duration: number | null }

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
    const [rawPositions, driverResult, controlResult, classification, official] = await Promise.all([
      upstreamJson<OpenF1Position[]>(`${OPENF1_BASE}/position?session_key=${key}`, 86400),
      upstreamJson<RawDriver[]>(`${OPENF1_BASE}/drivers?session_key=${key}`, 86400).catch(() => []),
      upstreamJson<RawNotice[]>(`${OPENF1_BASE}/race_control?session_key=${key}`, 86400).catch(() => []),
      upstreamJson<RawOutcome[]>(`${OPENF1_BASE}/session_result?session_key=${key}`, 86400).catch(() => []),
      getRaceResult(season, round).catch(() => null),
    ])
    if (!Array.isArray(rawPositions) || rawPositions.length > 100_000) throw new Error('Invalid position stream')
    const positions = rawPositions.filter(item => item && item.session_key === key && Number.isInteger(item.driver_number) && item.driver_number > 0 && Number.isInteger(item.position) && item.position > 0 && item.position <= 100 && Number.isFinite(Date.parse(item.date)))
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    if (!positions.length) return NextResponse.json({ error: 'No recorded positions available' }, { status: 404 })
    const start = Date.parse(positions[0].date)
    const duration = Math.max(1, Math.ceil((Date.parse(positions.at(-1)!.date) - start) / 1000))
    const statusByDriver = new Map<number, ReplayStatus>()
    for (const row of official?.Results ?? []) {
      const status = row.positionText
      if ((status === 'DNF' || status === 'DNS' || status === 'DSQ') && /^\d{1,3}$/.test(row.number) && Number(row.number) > 0) statusByDriver.set(Number(row.number), status)
    }
    if (Array.isArray(classification)) for (const row of classification) {
      if (!row || row.session_key !== key || !Number.isInteger(row.driver_number) || row.driver_number <= 0 || row.driver_number > 999) continue
      const status = row.dsq === true ? 'DSQ' : row.dns === true ? 'DNS' : row.dnf === true ? 'DNF' : undefined
      if (status) statusByDriver.set(row.driver_number, status)
    }
    const lastUpdate = new Map<number, number>()
    for (const row of positions) lastUpdate.set(row.driver_number, Date.parse(row.date))
    if ([...statusByDriver.values()].includes('DNF')) {
      const laps = await upstreamJson<RawLap[]>(`${OPENF1_BASE}/laps?session_key=${key}`, 86400).catch(() => [])
      if (Array.isArray(laps)) for (const lap of laps) {
        if (!lap || lap.session_key !== key || statusByDriver.get(lap.driver_number) !== 'DNF' || !Number.isInteger(lap.lap_number) || lap.lap_number < 1) continue
        const lapStart = Date.parse(lap.date_start)
        const lapEnd = lapStart + (lap.lap_duration && lap.lap_duration > 0 && lap.lap_duration < 600 ? lap.lap_duration * 1000 : 0)
        if (Number.isFinite(lapEnd) && lapEnd >= start && lapEnd <= start + duration * 1000) lastUpdate.set(lap.driver_number, Math.max(lastUpdate.get(lap.driver_number) ?? start, lapEnd))
      }
    }
    const retirementTimes = new Map<number, number>()
    if (Array.isArray(controlResult)) for (const notice of controlResult) {
      if (!notice || typeof notice.message !== 'string') continue
      const driver = Number(/\bCAR\s+(\d{1,3})(?:\s*\([A-Z0-9]{2,4}\))?\s+(?:HAS\s+)?RETIRED\b/i.exec(notice.message)?.[1])
      const time = Date.parse(notice.date)
      if (statusByDriver.get(driver) === 'DNF' && time >= start && time <= start + duration * 1000 && !retirementTimes.has(driver)) retirementTimes.set(driver, time)
    }
    const numbers = new Set([...lastUpdate.keys(), ...statusByDriver.keys()])
    const drivers: ReplayDriver[] = [...numbers].map(number => {
      const info = Array.isArray(driverResult) ? driverResult.find(item => item.driver_number === number) : undefined
      const status = statusByDriver.get(number)
      let outcome: ReplayOutcome | undefined
      if (status === 'DNF') {
        const retirement = retirementTimes.get(number)
        const timing = lastUpdate.get(number)
        const time = retirement ?? (timing === undefined ? start + duration * 1000 : Math.max(Date.parse(session.date_start), timing))
        outcome = { status, time: Math.min(duration, Math.max(0, (time - start) / 1000)), estimated: retirement === undefined && timing !== undefined }
      } else if (status) outcome = { status, time: status === 'DNS' ? 0 : duration }
      return { number, code: typeof info?.name_acronym === 'string' ? info.name_acronym.slice(0, 8) : String(number), name: typeof info?.full_name === 'string' ? info.full_name.slice(0, 100) : `Car ${number}`, colour: typeof info?.team_colour === 'string' && /^[a-f0-9]{6}$/i.test(info.team_colour) ? `#${info.team_colour}` : '#FFFFFF', outcome }
    })
    const notices: ReplayNotice[] = Array.isArray(controlResult) ? controlResult.filter(item => item && typeof item.message === 'string' && Number.isFinite(Date.parse(item.date))).map(item => ({
      time: (Date.parse(item.date) - start) / 1000, message: item.message.slice(0, 300), category: typeof item.category === 'string' ? item.category.slice(0, 30) : 'Race control',
    })).filter(item => item.time >= 0 && item.time <= duration).sort((a, b) => a.time - b.time) : []
    const data: ReplayData = { sessionKey: key, season, round, raceName: race.raceName, start: new Date(start).toISOString(), duration, drivers, events: positions.map(item => ({ time: (Date.parse(item.date) - start) / 1000, driver: item.driver_number, position: item.position })), notices }
    return publicData(data)
  } catch {
    return NextResponse.json({ error: 'Historical timing temporarily unavailable' }, { status: 502 })
  }
}
