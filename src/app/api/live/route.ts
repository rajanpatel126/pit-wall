import { NextResponse } from 'next/server'
import { currentSeason } from '@/lib/season'
import { liveConfigured, liveFetch } from '@/lib/live-openf1'
import { latestByDriver, liveStatus, type LiveSnapshot, type LiveDriverRow } from '@/lib/live-data'
import type { OpenF1Session, OpenF1Position, OpenF1Stint } from '@/types/openf1'

interface LiveDriver { driver_number: number; name_acronym?: string; full_name?: string; team_colour?: string }
interface Interval { driver_number: number; date: string; gap_to_leader: number | string | null; interval: number | string | null }
interface Notice { date: string; message: string; category: string }

let cached: { time: number; value: LiveSnapshot } | null = null
let pending: Promise<LiveSnapshot> | null = null

function empty(state: LiveSnapshot['state']): LiveSnapshot {
  return { state, season: currentSeason(), rows: [], notices: [] }
}

function gap(value: unknown): number | string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && /^\+?\d+ LAPS?$/i.test(value)) return value
  return null
}

async function snapshot(): Promise<LiveSnapshot> {
  if (!liveConfigured()) return empty('disabled')
  const now = Date.now()
  const sessions = await liveFetch<OpenF1Session>('sessions', 'latest')
  const session = sessions.find(item => Number.isSafeInteger(item.session_key) && item.session_key > 0 && Number.isFinite(Date.parse(item.date_start)) && Number.isFinite(Date.parse(item.date_end)) && Date.parse(item.date_start) - 30 * 60_000 <= now && now <= Date.parse(item.date_end) + 30 * 60_000)
  if (!session) return empty('offseason')
  const key = session.session_key
  const since = new Date(now - 120_000).toISOString()
  const [position, drivers, intervals, stints, notices] = await Promise.allSettled([
    liveFetch<OpenF1Position>('position', key), liveFetch<LiveDriver>('drivers', key),
    liveFetch<Interval>('intervals', key, since), liveFetch<OpenF1Stint>('stints', key), liveFetch<Notice>('race_control', key),
  ])
  if (position.status === 'rejected') return { ...empty('unavailable'), session: { name: session.session_name, circuit: session.circuit_short_name, start: session.date_start, end: session.date_end } }
  const positions = latestByDriver(position.value.filter(item => item.session_key === key && Number.isInteger(item.position) && item.position > 0 && item.position <= 100))
  const gaps = latestByDriver(intervals.status === 'fulfilled' ? intervals.value : [])
  const driverList = drivers.status === 'fulfilled' ? drivers.value : []
  const stintList = stints.status === 'fulfilled' ? stints.value : []
  const noticesList = notices.status === 'fulfilled' ? notices.value : []
  const numbers = new Set([...positions.keys(), ...driverList.map(item => item.driver_number).filter(number => Number.isInteger(number) && number > 0)])
  const rows: LiveDriverRow[] = [...numbers].map(number => {
    const driver = driverList.find(item => item.driver_number === number)
    const stint = stintList.filter(item => item.driver_number === number && item.session_key === key).sort((a, b) => b.stint_number - a.stint_number)[0]
    return {
      number, code: typeof driver?.name_acronym === 'string' ? driver.name_acronym.slice(0, 8) : String(number), name: typeof driver?.full_name === 'string' ? driver.full_name.slice(0, 100) : `Car ${number}`,
      colour: typeof driver?.team_colour === 'string' && /^[a-f0-9]{6}$/i.test(driver.team_colour) ? `#${driver.team_colour}` : '#FFFFFF',
      position: positions.get(number)?.position ?? null, gap: gap(gaps.get(number)?.gap_to_leader), interval: gap(gaps.get(number)?.interval),
      compound: typeof stint?.compound === 'string' && ['SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET'].includes(stint.compound) ? stint.compound : null,
      tyreAge: stint && Number.isInteger(stint.lap_end) && Number.isInteger(stint.lap_start) && Number.isInteger(stint.tyre_age_at_start) && stint.lap_end >= stint.lap_start ? stint.tyre_age_at_start + stint.lap_end - stint.lap_start + 1 : null,
    }
  }).sort((a, b) => (a.position ?? 999) - (b.position ?? 999))
  const recentDates = [...positions.values(), ...gaps.values()].map(item => Date.parse(item.date)).filter(Number.isFinite)
  const update = recentDates.length ? Math.max(...recentDates) : null
  return {
    state: liveStatus(update, now), season: session.year,
    session: { name: session.session_name, circuit: session.circuit_short_name, start: session.date_start, end: session.date_end },
    updatedAt: update === null ? undefined : new Date(update).toISOString(), rows,
    notices: noticesList.filter(item => typeof item.message === 'string' && Number.isFinite(Date.parse(item.date))).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 10).map(item => ({ date: item.date, message: item.message.slice(0, 300), category: typeof item.category === 'string' ? item.category.slice(0, 30) : 'Race control' })),
  }
}

export async function GET() {
  if (cached && Date.now() - cached.time < 25_000) return NextResponse.json(cached.value, { headers: { 'Cache-Control': 'no-store' } })
  if (!pending) pending = snapshot().catch(() => empty('unavailable'))
  try {
    const value = await pending
    cached = { value, time: Date.now() }
    return NextResponse.json(value, { headers: { 'Cache-Control': 'public, s-maxage=25, stale-while-revalidate=5' } })
  } finally { pending = null }
}
