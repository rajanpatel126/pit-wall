export interface LiveDriverRow {
  number: number
  code: string
  name: string
  colour: string
  position: number | null
  gap: number | string | null
  interval: number | string | null
  compound: string | null
  tyreAge: number | null
}

export interface LiveNotice { date: string; message: string; category: string }

export interface LiveSnapshot {
  state: 'disabled' | 'offseason' | 'waiting' | 'live' | 'stale' | 'unavailable'
  season: number
  session?: { name: string; circuit: string; start: string; end: string }
  updatedAt?: string
  rows: LiveDriverRow[]
  notices: LiveNotice[]
}

export function latestByDriver<T extends { driver_number: number; date: string }>(records: T[]): Map<number, T> {
  const result = new Map<number, T>()
  for (const record of records) {
    const date = Date.parse(record.date)
    if (!Number.isInteger(record.driver_number) || record.driver_number <= 0 || !Number.isFinite(date)) continue
    const previous = result.get(record.driver_number)
    if (!previous || date >= Date.parse(previous.date)) result.set(record.driver_number, record)
  }
  return result
}

export function liveStatus(lastUpdate: number | null, now: number): 'waiting' | 'live' | 'stale' {
  if (lastUpdate === null || !Number.isFinite(lastUpdate)) return 'waiting'
  return now - lastUpdate > 120_000 || lastUpdate > now + 60_000 ? 'stale' : 'live'
}
