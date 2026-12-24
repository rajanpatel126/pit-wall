import type { JolpicaRace, JolpicaResult, JolpicaQualifyingRace } from '@/types/jolpica'

export type ResultKind = 'results' | 'sprint' | 'qualifying'
export type ResultEntry = JolpicaResult | JolpicaQualifyingRace['QualifyingResults'][number]
export interface ResultRace extends JolpicaRace {
  Results?: JolpicaResult[]
  SprintResults?: JolpicaResult[]
  QualifyingResults?: JolpicaQualifyingRace['QualifyingResults']
}
export interface ResultPage {
  MRData: { total: string; offset: string; limit: string; RaceTable?: { Races: ResultRace[] } }
}

export function finiteNumericText(value: unknown): value is string {
  return typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value))
}

export function checkResultPage(page: ResultPage, offset: number, expectedTotal?: number): { total: number; limit: number } {
  const { total: rawTotal, offset: rawOffset, limit: rawLimit, RaceTable } = page.MRData
  const total = Number(rawTotal), limit = Number(rawLimit)
  if (typeof rawTotal !== 'string' || typeof rawOffset !== 'string' || typeof rawLimit !== 'string' || !/^\d+$/.test(rawTotal) || !/^\d+$/.test(rawOffset) || !/^\d+$/.test(rawLimit) || !Number.isSafeInteger(total) || total > 2000 || Number(rawOffset) !== offset || !Number.isSafeInteger(limit) || limit < 1 || (expectedTotal !== undefined && total !== expectedTotal)) throw new Error('Invalid season result page')
  if (!Array.isArray(RaceTable?.Races) && (total > 0 || RaceTable !== undefined)) throw new Error('Invalid race result list')
  // The caller counts only the entries for the requested result type.
  return { total, limit }
}

export function resultEntries(race: ResultRace, kind: ResultKind): ResultEntry[] {
  if (kind === 'results') return race.Results ?? []
  if (kind === 'sprint') return race.SprintResults ?? []
  return race.QualifyingResults ?? []
}

export function mergeResultPages(pages: ResultPage[], season: number, kind: ResultKind): ResultRace[] {
  const races = new Map<string, { race: ResultRace; results: Map<string, ResultEntry> }>()
  for (const page of pages) {
    for (const race of page.MRData.RaceTable?.Races ?? []) {
      if (race.season !== String(season) || typeof race.round !== 'string' || !/^[1-9]\d?$/.test(race.round) || typeof race.raceName !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(race.date) || typeof race.Circuit?.circuitId !== 'string' || typeof race.Circuit?.circuitName !== 'string' || typeof race.Circuit?.Location?.country !== 'string') throw new Error('Invalid race result metadata')
      const entries = resultEntries(race, kind)
      if (!Array.isArray(entries)) throw new Error('Invalid result entries')
      const item = races.get(race.round) ?? { race, results: new Map<string, ResultEntry>() }
      if (item.race.date !== race.date || item.race.Circuit.circuitId !== race.Circuit.circuitId || item.race.raceName !== race.raceName) throw new Error('Conflicting race metadata across pages')
      for (const entry of entries) {
        const id = entry.Driver?.driverId
        if (typeof id !== 'string' || !id || typeof entry.Driver.givenName !== 'string' || typeof entry.Driver.familyName !== 'string' || typeof entry.position !== 'string' || !/^\d+$/.test(entry.position) || !Number.isSafeInteger(Number(entry.position)) || Number(entry.position) < 1 || typeof entry.Constructor?.constructorId !== 'string' || typeof entry.Constructor.name !== 'string') throw new Error('Invalid result entry')
        if (kind !== 'qualifying' && (!('points' in entry) || !finiteNumericText(entry.points))) throw new Error('Invalid result points')
        const resultKey = `${id}:${entry.Constructor.constructorId}:${entry.position}:${'number' in entry ? entry.number : ''}`
        if (item.results.has(resultKey)) throw new Error('Duplicate result across pages')
        item.results.set(resultKey, entry)
      }
      races.set(race.round, item)
    }
  }
  return [...races.values()].map(({ race, results }) => {
    const entries = [...results.values()].sort((a, b) => Number(a.position) - Number(b.position))
    if (kind === 'results') return { ...race, Results: entries as JolpicaResult[] }
    if (kind === 'sprint') return { ...race, SprintResults: entries as JolpicaResult[] }
    return { ...race, QualifyingResults: entries }
  }).sort((a, b) => Number(a.round) - Number(b.round))
}
