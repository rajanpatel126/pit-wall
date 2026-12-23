import { JOLPICA_BASE, upstreamJson } from '@/lib/upstream'
import { mergeResultPages, resultEntries, type ResultKind, type ResultPage, type ResultRace } from './result-pages'
import type { JolpicaRaceResult, JolpicaResult, JolpicaQualifyingRace } from '@/types/jolpica'

const cache = new Map<string, { updated: number; races: ResultRace[] }>()
const pending = new Map<string, Promise<ResultRace[]>>()
const DAY = 86_400_000
const HOUR = 3_600_000

async function fetchSeason(season: number, kind: ResultKind): Promise<ResultRace[]> {
  const pages: ResultPage[] = []
  const endpoint = `${JOLPICA_BASE}/${season}/${kind}.json`
  for (let offset = 0; offset < 2000;) {
    const page = await upstreamJson<ResultPage>(`${endpoint}?limit=100&offset=${offset}`, 3600)
    const total = Number(page.MRData.total)
    if (!Number.isInteger(total) || total < 0 || total > 2000 || Number(page.MRData.offset) !== offset) throw new Error('Invalid season result page')
    const count = (page.MRData.RaceTable?.Races ?? []).reduce((sum, race) => sum + resultEntries(race, kind).length, 0)
    pages.push(page)
    if (offset + count === total) return mergeResultPages(pages, season, kind)
    if (!count || offset + count > total) throw new Error('Incomplete season result page')
    offset += count
  }
  throw new Error('Result pagination limit exceeded')
}

async function getResults(season: number, kind: ResultKind): Promise<ResultRace[]> {
  const key = `${season}:${kind}`
  const previous = cache.get(key)
  const now = Date.now()
  if (previous && now - previous.updated < HOUR) return previous.races
  const inFlight = pending.get(key)
  if (inFlight) return inFlight
  const request = fetchSeason(season, kind).then(races => {
    if (cache.size >= 24 && !cache.has(key)) cache.delete(cache.keys().next().value!)
    cache.set(key, { updated: Date.now(), races })
    return races
  }).catch(error => {
    // A complete recently retrieved season is preferable to a partial update.
    if (previous && now - previous.updated < DAY) return previous.races
    throw error
  }).finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}

export async function getSeasonRaceResults(season: number): Promise<JolpicaRaceResult[]> {
  return (await getResults(season, 'results')).map(race => ({ ...race, Results: race.Results ?? [] }))
}

export async function getSeasonSprintResults(season: number): Promise<{ round: string; SprintResults: JolpicaResult[] }[]> {
  if (season < 2021) return []
  return (await getResults(season, 'sprint')).map(race => ({ round: race.round, SprintResults: race.SprintResults ?? [] }))
}

export async function getSeasonQualifyingResults(season: number): Promise<JolpicaQualifyingRace[]> {
  return (await getResults(season, 'qualifying')).map(race => ({ ...race, QualifyingResults: race.QualifyingResults ?? [] }))
}
