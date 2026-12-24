import type { JolpicaRace } from '@/types/jolpica'

export function validRaceDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const instant = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(instant) && new Date(instant).toISOString().slice(0, 10) === value
}

export function sessionStart(date: string, time?: string): string | null {
  if (!time || !validRaceDate(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\dZ?$/.test(time)) return null
  const iso = `${date}T${time.endsWith('Z') ? time : `${time}Z`}`
  return Number.isFinite(Date.parse(iso)) ? iso : null
}

export function raceDayPassed(race: JolpicaRace, now = new Date()): boolean {
  return race.date < now.toISOString().slice(0, 10)
}

export function formatRaceDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}


export interface WeekendSession {
  id: string
  label: string
  date?: string
  start: string | null
}

export function weekendSessions(race: JolpicaRace): WeekendSession[] {
  const sprint = Boolean(race.Sprint || race.SprintQualifying || race.SprintShootout || race.weekendFormat === 'sprint')
  const sessions: WeekendSession[] = []
  const add = (id: string, label: string, value?: { date: string; time?: string }, expected = false) => {
    if (value || expected) sessions.push({ id, label, date: value?.date, start: value ? sessionStart(value.date, value.time) : null })
  }

  // Older sprint formats scheduled a second practice and used qualifying before the sprint.
  // Keep published sessions and their chronological order for historical weekends.
  const modern = Number(race.season) >= 2024
  add('fp1', 'Practice 1', race.FirstPractice, Boolean(race.weekendFormat))
  if (sprint && modern) {
    add('sq', 'Sprint Qualifying', race.SprintQualifying ?? race.SecondPractice, true)
    add('sprint', 'Sprint', race.Sprint, true)
  } else {
    add('fp2', 'Practice 2', race.SecondPractice, race.weekendFormat === 'standard')
    add('fp3', 'Practice 3', race.ThirdPractice, race.weekendFormat === 'standard')
    if (sprint) add('shootout', 'Sprint Shootout', race.SprintShootout)
  }
  add('qualifying', 'Qualifying', race.Qualifying, Boolean(race.weekendFormat))
  if (sprint && !modern) add('sprint', 'Sprint', race.Sprint)
  add('race', 'Race', race, true)

  // Every populated historical schedule is sorted by the actual published start time.
  // Missing entries retain their announced format order.
  if (sessions.every(session => session.start)) {
    sessions.sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))
  }
  return sessions
}

export function nextWeekendSession(sessions: WeekendSession[], now: number): WeekendSession | undefined {
  return sessions.filter(session => session.start && Date.parse(session.start) > now)
    .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))[0]
}

export function sessionStatus(session: WeekendSession, now: number): 'Time TBC' | 'Upcoming' | 'Scheduled start passed' {
  if (!session.start) return 'Time TBC'
  return Date.parse(session.start) > now ? 'Upcoming' : 'Scheduled start passed'
}
