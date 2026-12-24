import { NextResponse } from 'next/server'
import { parseSeason } from '@/lib/season'
import { getSchedule } from '@/lib/schedule'
import { weekendSessions } from '@/lib/race-time'
import { buildCalendar, type CalendarEvent } from '@/lib/calendar-export'

const ALLOWED_REMINDERS = new Set(['0', '15', '30', '60'])

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const season = parseSeason(params.get('season'))
  const reminder = params.get('reminder') ?? '30'
  if (season === null || !ALLOWED_REMINDERS.has(reminder)) return NextResponse.json({ error: 'Invalid season or reminder' }, { status: 400 })

  try {
    const schedule = await getSchedule(season)
    const attribution = schedule.attribution ? ` Source: ${schedule.attribution.publisher}, ${schedule.attribution.release}, ${schedule.attribution.license}. ${schedule.attribution.sourceUrl} ${schedule.attribution.licenseUrl}` : ''
    const events: CalendarEvent[] = []
    for (const race of schedule.races) {
      const location = `${race.Circuit.circuitName}, ${race.Circuit.Location.country}`
      const sessions = weekendSessions(race)
      const known = sessions.filter(session => session.start)
      for (const session of known) {
        events.push({ id: `${season}-${race.round}-${session.id}`, title: `${race.raceName} · ${session.label}`, location, start: session.start!, description: `Published session time. Check for schedule changes before the event.${attribution}` })
      }
      if (!known.length || !known.some(session => session.id === 'race')) {
        const first = race.weekendStart ?? race.date
        const end = new Date(`${race.date}T00:00:00Z`)
        end.setUTCDate(end.getUTCDate() + 1)
        events.push({ id: `${season}-${race.round}-dates`, title: `${race.raceName} · Dates (times pending)`, location, start: first, end: end.toISOString().slice(0, 10), allDay: true, description: `Exact start times are unavailable. This is an all-day calendar entry.${attribution}` })
      }
    }
    return new Response(buildCalendar(season, events, Number(reminder)), { headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="pit-wall-${season}.ics"`,
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
    } })
  } catch {
    return NextResponse.json({ error: 'Calendar temporarily unavailable' }, { status: 502 })
  }
}
