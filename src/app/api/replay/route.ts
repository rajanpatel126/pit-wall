import { NextResponse } from 'next/server'
import { parseSeason } from '@/lib/season'
import { getSchedule } from '@/lib/schedule'
import { matchRaceSession } from '@/lib/openf1-session'
import { getRaceResult } from '@/lib/season-results'
import { OPENF1_BASE, publicData, upstreamJson, UpstreamResponseError } from '@/lib/upstream'
import type { OpenF1Session, OpenF1Position } from '@/types/openf1'
import { parseGap, type ReplayData, type ReplayDriver, type ReplayNotice, type ReplayOutcome, type ReplayStatus, type TimingSample } from '@/lib/replay'
import { historicalConstructorColour } from '@/lib/teams'

interface RawDriver { session_key: number; driver_number: number; name_acronym?: string; full_name?: string; team_colour?: string }
interface RawNotice { session_key: number; date: string; message: string; category: string; flag?: string; scope?: string; driver_number?: number }
interface RawInterval { session_key: number; driver_number: number; date: string; interval: unknown; gap_to_leader: unknown }
interface RawOutcome { session_key: number; driver_number: number; dnf?: boolean; dns?: boolean; dsq?: boolean }
interface RawLap { session_key: number; driver_number: number; lap_number: number; date_start: string; lap_duration: number | null }

// A cold replay may need several endpoints. Respect the provider's short burst limit.
async function replayFeed<T>(path: string, deadline: AbortSignal, maxBytes?: number): Promise<T[]> {
  const read = () => upstreamJson<T[]>(OPENF1_BASE + '/' + path, 86400, deadline, maxBytes)
  try {
    return await read()
  } catch (error) {
    if (!(error instanceof UpstreamResponseError) || error.status !== 429 || deadline.aborted) throw error
    await new Promise(resolve => setTimeout(resolve, 1100))
    return read()
  }
}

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
    const deadline = AbortSignal.timeout(20_000)
    const [rawPositions, official, controlResult, laps] = await Promise.all([
      replayFeed<OpenF1Position>(`position?session_key=${key}`, deadline),
      getRaceResult(season, round).catch(() => null),
      replayFeed<RawNotice>(`race_control?session_key=${key}`, deadline).catch(() => []),
      replayFeed<RawLap>(`laps?session_key=${key}`, deadline).catch(() => []),
    ])
    if (!Array.isArray(rawPositions) || rawPositions.length > 100_000) throw new Error('Invalid position stream')
    const positions = rawPositions.filter(item => item && item.session_key === key && Number.isInteger(item.driver_number) && item.driver_number > 0 && Number.isInteger(item.position) && item.position > 0 && item.position <= 100 && Number.isFinite(Date.parse(item.date)))
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    if (!positions.length) return NextResponse.json({ error: 'No recorded positions available' }, { status: 404 })
    const known = new Set(official?.Results.map(row => Number(row.number)))
    const needDrivers = positions.some(row => !known.has(row.driver_number))
    const [gaps, driverResult, classification] = await Promise.all([
      replayFeed<RawInterval>(`intervals?session_key=${key}`, deadline, 12 * 1024 * 1024).catch(() => []),
      needDrivers ? replayFeed<RawDriver>(`drivers?session_key=${key}`, deadline).catch(() => []) : [],
      !official?.Results.length ? replayFeed<RawOutcome>(`session_result?session_key=${key}`, deadline).catch(() => []) : [],
    ])
    const start = Date.parse(positions[0].date)
    const controls = Array.isArray(controlResult) ? controlResult.filter(item => item && item.session_key === key && typeof item.message === 'string' && Number.isFinite(Date.parse(item.date))) : []
    const flags = controls.filter(item => (item.flag === 'CHEQUERED' || /^CHEQUERED FLAG$/i.test(item.message.trim())) && (!item.scope || item.scope === 'Track'))
      .map(item => (Date.parse(item.date) - start) / 1000).filter(time => time >= 0 && start + time * 1000 <= end + 60_000)
    const chequeredAt = flags.length ? Math.min(...flags) : undefined
    const duration = Math.max(1, Math.ceil(Math.max(chequeredAt ?? 0, (Date.parse(positions.at(-1)!.date) - start) / 1000)))
    const winner = official?.Results.find(row => row.positionText === '1')
    const totalLaps = winner && /^[1-9]\d{0,2}$/.test(winner.laps) ? Number(winner.laps) : undefined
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
    // The first car across the line starts the new race lap, even when the lead changes.
    const crossings = new Map<number, number>()
    if (Array.isArray(laps) && laps.length <= 20_000) {
      for (const lap of laps) {
        if (!lap || lap.session_key !== key || !lastUpdate.has(lap.driver_number) || !Number.isInteger(lap.lap_number) || lap.lap_number < 1 || lap.lap_number > (totalLaps ?? 999)) continue
        const lapStart = Date.parse(lap.date_start)
        if (!Number.isFinite(lapStart) || lapStart < Date.parse(session.date_start) - 60_000 || lapStart > start + duration * 1000) continue
        const time = Math.max(0, (lapStart - start) / 1000)
        if (time < (chequeredAt ?? Infinity)) crossings.set(lap.lap_number, Math.min(time, crossings.get(lap.lap_number) ?? Infinity))
        if (statusByDriver.get(lap.driver_number) !== 'DNF') continue
        const lapEnd = lapStart + (lap.lap_duration && lap.lap_duration > 0 && lap.lap_duration < 600 ? lap.lap_duration * 1000 : 0)
        if (Number.isFinite(lapEnd) && lapEnd >= start && lapEnd <= start + duration * 1000) lastUpdate.set(lap.driver_number, Math.max(lastUpdate.get(lap.driver_number) ?? start, lapEnd))
      }
    }
    const retirementTimes = new Map<number, number>()
    for (const notice of controls) {
      if (!notice || typeof notice.message !== 'string') continue
      const driver = Number(/\bCAR\s+(\d{1,3})(?:\s*\([A-Z0-9]{2,4}\))?\s+(?:HAS\s+)?RETIRED\b/i.exec(notice.message)?.[1])
      const time = Date.parse(notice.date)
      if (statusByDriver.get(driver) === 'DNF' && time >= start && time <= start + duration * 1000 && !retirementTimes.has(driver)) retirementTimes.set(driver, time)
    }
    const numbers = new Set([...lastUpdate.keys(), ...statusByDriver.keys()])
    const drivers: ReplayDriver[] = [...numbers].map(number => {
      const info = Array.isArray(driverResult) ? driverResult.find(item => item?.session_key === key && item.driver_number === number) : undefined
      const result = official?.Results.find(row => Number(row.number) === number)
      const status = statusByDriver.get(number)
      let outcome: ReplayOutcome | undefined
      if (status === 'DNF') {
        const retirement = retirementTimes.get(number)
        const timing = lastUpdate.get(number)
        const time = retirement ?? (timing === undefined ? start + duration * 1000 : Math.max(Date.parse(session.date_start), timing))
        outcome = { status, time: Math.min(duration, Math.max(0, (time - start) / 1000)), estimated: retirement === undefined && timing !== undefined }
      } else if (status) outcome = { status, time: status === 'DNS' ? 0 : duration }
      const code = [result?.Driver.code, info?.name_acronym].find(value => typeof value === 'string' && /^[A-Z]{3}$/.test(value))
      const name = result ? `${result.Driver.givenName} ${result.Driver.familyName}` : info?.full_name
      const colour = result && historicalConstructorColour(result.Constructor.constructorId, season)
      const providerColour = typeof info?.team_colour === 'string' && /^[a-f0-9]{6}$/i.test(info.team_colour) ? `#${info.team_colour}` : undefined
      return { number, code: code ?? '—', name: typeof name === 'string' ? name.slice(0, 100) : `Car ${number}`, colour: colour ?? providerColour ?? '#8995A7', outcome }
    })
    const notices: ReplayNotice[] = controls.map(item => ({
      time: (Date.parse(item.date) - start) / 1000, message: item.message.slice(0, 300), category: typeof item.category === 'string' ? item.category.slice(0, 30) : 'Race control',
    })).filter(item => item.time >= 0 && item.time <= duration).sort((a, b) => a.time - b.time)
    const intervals: Record<number, TimingSample[]> = {}
    if (Array.isArray(gaps) && gaps.length <= 100_000) {
      for (const item of gaps) {
        if (!item || item.session_key !== key || !numbers.has(item.driver_number)) continue
        const time = (Date.parse(item.date) - start) / 1000
        if (!Number.isFinite(time) || time < 0 || time > duration) continue
        const series = intervals[item.driver_number] ??= []
        series.push({ time, gap: parseGap(item.gap_to_leader), interval: parseGap(item.interval) })
      }
      for (const series of Object.values(intervals)) series.sort((a, b) => a.time - b.time)
    }
    const lapStarts = [...crossings].map(([lap, time]) => ({ lap, time })).sort((a, b) => a.time - b.time)
    const data: ReplayData = { sessionKey: key, season, round, raceName: race.raceName, start: new Date(start).toISOString(), duration, drivers, events: positions.map(item => ({ time: (Date.parse(item.date) - start) / 1000, driver: item.driver_number, position: item.position })), notices, laps: lapStarts, totalLaps, chequeredAt, intervals }
    return publicData(data)
  } catch {
    return NextResponse.json({ error: 'Historical timing temporarily unavailable' }, { status: 502 })
  }
}
