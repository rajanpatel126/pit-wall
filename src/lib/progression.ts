export interface ScoredResult {
  round: string
  driverId: string
  points: number
  kind: 'race' | 'sprint'
  entryId?: string
}

export interface ProgressionDriver {
  id: string
  code: string
  name: string
  constructorId?: string
  officialPoints: number
}

export interface ProgressionSeries extends ProgressionDriver {
  points: number[]
}

export function buildProgression(drivers: ProgressionDriver[], results: ScoredResult[]) {
  const rounds = [...new Set(results.map(result => Number(result.round)).filter(round => Number.isInteger(round) && round > 0))].sort((a, b) => a - b)
  const totals = new Map<string, number>()
  const seen = new Set<string>()
  for (const result of results) {
    const round = Number(result.round)
    if (!Number.isInteger(round) || round < 1 || !Number.isFinite(result.points)) continue
    const event = `${round}:${result.kind}:${result.driverId}:${result.entryId ?? ''}`
    if (seen.has(event)) continue
    seen.add(event)
    const key = `${round}:${result.driverId}`
    totals.set(key, (totals.get(key) ?? 0) + result.points)
  }
  const series: ProgressionSeries[] = drivers.map(driver => {
    let total = 0
    return { ...driver, points: rounds.map(round => (total += totals.get(`${round}:${driver.id}`) ?? 0)) }
  })
  return { rounds, series }
}
