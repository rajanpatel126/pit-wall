import type { JolpicaRace } from '@/types/jolpica'

export function sessionStart(date: string, time?: string): string | null {
  if (!time || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}:\d{2}Z?$/.test(time)) return null
  const iso = `${date}T${time.endsWith('Z') ? time : `${time}Z`}`
  return Number.isFinite(Date.parse(iso)) ? iso : null
}

export function raceDayPassed(race: JolpicaRace, now = new Date()): boolean {
  return race.date < now.toISOString().slice(0, 10)
}

export function formatRaceDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
