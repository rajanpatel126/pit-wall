export interface ReplayEvent { time: number; driver: number; position: number }
export interface ReplayDriver { number: number; code: string; name: string; colour: string }
export interface ReplayNotice { time: number; message: string; category: string }
export interface ReplayData { season: number; round: string; raceName: string; start: string; duration: number; drivers: ReplayDriver[]; events: ReplayEvent[]; notices: ReplayNotice[] }

export function positionsAt(events: ReplayEvent[], elapsed: number): { driver: number; position: number }[] {
  const positions = new Map<number, number>()
  for (const event of events) {
    if (event.time > elapsed) break
    positions.set(event.driver, event.position)
  }
  return [...positions].map(([driver, position]) => ({ driver, position })).sort((a, b) => a.position - b.position || a.driver - b.driver)
}

export function formatElapsed(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor(safe / 60) % 60
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`
}
