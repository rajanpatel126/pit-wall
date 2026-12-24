import { JOLPICA_BASE, upstreamJson } from '@/lib/upstream'
import { checkResultPage, mergeResultPages, resultEntries, type ResultKind, type ResultPage, type ResultRace } from './result-pages'
import type { JolpicaRaceResult, JolpicaResult, JolpicaQualifyingRace } from '@/types/jolpica'
import { hasHistorySeason } from '@/lib/history-source'
import { getHistorySeason } from '@/lib/history'

const cache = new Map<string, { updated: number; races: ResultRace[] }>()
const pending = new Map<string, Promise<ResultRace[]>>()
const retryAfter = new Map<string, number>()
const DAY = 86_400_000
const HOUR = 3_600_000

async function fetchResults(season: number, kind: ResultKind, round?: string): Promise<ResultRace[]> {
  const pages: ResultPage[] = []
  const endpoint = `${JOLPICA_BASE}/${season}${round ? `/${round}` : ''}/${kind}.json`
  const deadline = AbortSignal.timeout(25_000)
  let expectedTotal: number | undefined
  for (let offset = 0; offset < 2000;) {
    const page = await upstreamJson<ResultPage>(`${endpoint}?limit=100&offset=${offset}`, round ? 600 : 3600, deadline)
    const { total, limit } = checkResultPage(page, offset, expectedTotal)
    expectedTotal = total
    const count = (page.MRData.RaceTable?.Races ?? []).reduce((sum, race) => sum + resultEntries(race, kind).length, 0)
    if (!Number.isSafeInteger(count) || count > limit) throw new Error('Invalid result count')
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
  if ((retryAfter.get(key) ?? 0) > now) {
    if (previous && now - previous.updated < DAY) return previous.races
    throw new Error('Season results are temporarily unavailable')
  }
  const request = fetchResults(season, kind).then(races => {
    if (cache.size >= 24 && !cache.has(key)) cache.delete(cache.keys().next().value!)
    cache.set(key, { updated: Date.now(), races })
    retryAfter.delete(key)
    return races
  }).catch(error => {
    // Avoid retry storms when a provider rejects or times out on result pages.
    retryAfter.set(key, Date.now() + 30_000)
    // A complete recently retrieved season is preferable to a partial update.
    if (previous && now - previous.updated < DAY) return previous.races
    throw error
  }).finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}

export async function getSeasonRaceResults(season: number): Promise<JolpicaRaceResult[]> {
  if (hasHistorySeason(season)) {
    const { races } = await getHistorySeason(season)
    return races.map(entry => ({ ...entry.race, Results: entry.Results }))
  }
  return (await getResults(season, 'results')).map(race => ({ ...race, Results: race.Results ?? [] }))
}

async function getRoundResult(season: number, kind: ResultKind, round: string): Promise<ResultRace | null> {
  if (hasHistorySeason(season)) {
    const { races } = await getHistorySeason(season)
    const entry = round === 'last' ? races.at(-1) : races.find(item => item.race.round === round)
    if (!entry) return null
    if (kind === 'results') return { ...entry.race, Results: entry.Results }
    if (kind === 'sprint') return { ...entry.race, SprintResults: entry.SprintResults }
    return { ...entry.race, QualifyingResults: entry.QualifyingResults }
  }
  const key = `${season}:${kind}`
  const cached = cache.get(key)
  const select = (races: ResultRace[]) => round === 'last' ? races.at(-1) : races.find(race => race.round === round)
  let seasonAttempted = false
  let seasonError: unknown
  // Reuse complete season data when it is being loaded or is already fresh.
  if ((cached && Date.now() - cached.updated < HOUR) || pending.has(key)) {
    seasonAttempted = true
    try {
      const result = select(await getResults(season, kind))
      if (result) return result
    } catch (error) { seasonError = error }
  }
  try {
    const races = await fetchResults(season, kind, round)
    if (races.length > 1 || (races.length === 1 && round !== 'last' && races[0].round !== round)) throw new Error('Unexpected race result')
    return select(races) ?? null
  } catch {
    if (seasonAttempted) {
      if (seasonError) throw seasonError
      return null
    }
    return select(await getResults(season, kind)) ?? null
  }
}

export async function getRaceResult(season: number, round: string): Promise<JolpicaRaceResult | null> {
  const result = await getRoundResult(season, 'results', round)
  return result ? { ...result, Results: result.Results ?? [] } : null
}

export async function getRoundQualifyingResults(season: number, round: string): Promise<JolpicaQualifyingRace['QualifyingResults']> {
  return (await getRoundResult(season, 'qualifying', round))?.QualifyingResults ?? []
}

export async function getRoundSprintResults(season: number, round: string): Promise<JolpicaResult[]> {
  if (season < 2021) return []
  return (await getRoundResult(season, 'sprint', round))?.SprintResults ?? []
}

export async function getSeasonSprintResults(season: number): Promise<{ round: string; SprintResults: JolpicaResult[] }[]> {
  if (season < 2021) return []
  if (hasHistorySeason(season)) return (await getHistorySeason(season)).races.filter(entry => entry.SprintResults.length > 0).map(entry => ({ round: entry.race.round, SprintResults: entry.SprintResults }))
  return (await getResults(season, 'sprint')).map(race => ({ round: race.round, SprintResults: race.SprintResults ?? [] }))
}

export async function getSeasonQualifyingResults(season: number): Promise<JolpicaQualifyingRace[]> {
  if (hasHistorySeason(season)) return (await getHistorySeason(season)).races.filter(entry => entry.QualifyingResults.length > 0).map(entry => ({ ...entry.race, QualifyingResults: entry.QualifyingResults }))
  return (await getResults(season, 'qualifying')).map(race => ({ ...race, QualifyingResults: race.QualifyingResults ?? [] }))
}
