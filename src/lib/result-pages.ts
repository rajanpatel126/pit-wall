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

export function resultEntries(race: ResultRace, kind: ResultKind): ResultEntry[] {
  if (kind === 'results') return race.Results ?? []
  if (kind === 'sprint') return race.SprintResults ?? []
  return race.QualifyingResults ?? []
}

export function mergeResultPages(pages: ResultPage[], season: number, kind: ResultKind): ResultRace[] {
  const races = new Map<string, { race: ResultRace; results: Map<string, ResultEntry> }>()
  for (const page of pages) {
    for (const race of page.MRData.RaceTable?.Races ?? []) {
      if (race.season !== String(season) || !/^[1-9]\d?$/.test(race.round) || typeof race.raceName !== 'string' || !race.Circuit) throw new Error('Invalid race result metadata')
      const entries = resultEntries(race, kind)
      if (!Array.isArray(entries)) throw new Error('Invalid result entries')
      const item = races.get(race.round) ?? { race, results: new Map<string, ResultEntry>() }
      for (const entry of entries) {
        const id = entry.Driver?.driverId
        if (typeof id !== 'string' || !id || !/^\d+$/.test(entry.position) || Number(entry.position) < 1 || !entry.Constructor) throw new Error('Invalid result entry')
        if (kind !== 'qualifying' && (!('points' in entry) || typeof entry.points !== 'string' || !entry.points.trim() || !Number.isFinite(Number(entry.points)))) throw new Error('Invalid result points')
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
