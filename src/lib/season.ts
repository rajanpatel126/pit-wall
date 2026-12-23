export const FIRST_SEASON = 1950

export function currentSeason(now = new Date()): number {
  return now.getUTCFullYear()
}

export function parseSeason(value: string | null, now = new Date()): number | null {
  if (value === null) return currentSeason(now)
  if (!/^\d{4}$/.test(value)) return null
  const year = Number(value)
  return year >= FIRST_SEASON && year <= currentSeason(now) + 1 ? year : null
}

export function seasonUrl(path: string, season: number): string {
  return `${path}${path.includes('?') ? '&' : '?'}season=${season}`
}

export function seasonFinished(races: { date: string }[], today: string): boolean {
  return races.length > 0 && races.every(race => /^\d{4}-\d{2}-\d{2}$/.test(race.date) && race.date < today)
}

export function automaticSeason(year: number, completed: boolean, nextScheduleAvailable: boolean): number {
  return completed && nextScheduleAvailable ? year + 1 : year
}
