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
