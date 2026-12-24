import type { JolpicaRaceResult, JolpicaQualifyingRace } from '@/types/jolpica'

export interface HeadToHead {
  first: number
  second: number
  ties: number
  compared: number
}

export function comparePositions(first: Map<string, number>, second: Map<string, number>): HeadToHead {
  const result = { first: 0, second: 0, ties: 0, compared: 0 }
  for (const [round, position] of first) {
    const other = second.get(round)
    if (other === undefined) continue
    result.compared++
    if (position < other) result.first++
    else if (position > other) result.second++
    else result.ties++
  }
  return result
}

export function racePositions(races: JolpicaRaceResult[], driverId: string): Map<string, number> {
  const positions = new Map<string, number>()
  for (const race of races) {
    const result = race.Results?.find(item => item.Driver.driverId === driverId)
    if (result && /^\d+$/.test(result.positionText) && Number(result.position) > 0) positions.set(race.round, Number(result.position))
  }
  return positions
}

export function qualifyingPositions(races: JolpicaQualifyingRace[], driverId: string): Map<string, number> {
  const positions = new Map<string, number>()
  for (const race of races) {
    const result = race.QualifyingResults?.find(item => item.Driver.driverId === driverId)
    if (result && /^\d+$/.test(result.positionText ?? result.position) && /^\d+$/.test(result.position) && Number(result.position) > 0) positions.set(race.round, Number(result.position))
  }
  return positions
}

export function gridPositions(races: JolpicaRaceResult[], driverId: string): Map<string, number> {
  const positions = new Map<string, number>()
  for (const race of races) {
    const result = race.Results.find(item => item.Driver.driverId === driverId)
    if (result && /^\d+$/.test(result.grid) && Number(result.grid) > 0) positions.set(race.round, Number(result.grid))
  }
  return positions
}
