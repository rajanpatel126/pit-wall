export interface ReplayEvent { time: number; driver: number; position: number }
export type ReplayStatus = 'DNF' | 'DNS' | 'DSQ'
export interface ReplayOutcome { status: ReplayStatus; time: number; estimated?: boolean }
export interface ReplayDriver { number: number; code: string; name: string; colour: string; outcome?: ReplayOutcome }
export interface ReplayNotice { time: number; message: string; category: string }
export interface ReplayData { sessionKey?: number; season: number; round: string; raceName: string; start: string; duration: number; drivers: ReplayDriver[]; events: ReplayEvent[]; notices: ReplayNotice[] }

export function positionsAt(events: ReplayEvent[], elapsed: number): { driver: number; position: number }[] {
  const positions = new Map<number, number>()
  for (const event of events) {
    if (event.time > elapsed) break
    positions.set(event.driver, event.position)
  }
  return [...positions].map(([driver, position]) => ({ driver, position })).sort((a, b) => a.position - b.position || a.driver - b.driver)
}

export function timingTowerAt(data: ReplayData, elapsed: number) {
  const inactive = data.drivers.filter(driver => driver.outcome && driver.outcome.time <= elapsed)
  const inactiveNumbers = new Set(inactive.map(driver => driver.number))
  return [
    ...positionsAt(data.events, elapsed).filter(row => !inactiveNumbers.has(row.driver)).map(row => ({ ...row, outcome: undefined })),
    ...inactive.sort((a, b) => b.outcome!.time - a.outcome!.time || a.number - b.number)
      .map(driver => ({ driver: driver.number, position: null, outcome: driver.outcome })),
  ]
}

export function formatElapsed(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor(safe / 60) % 60
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`
}
