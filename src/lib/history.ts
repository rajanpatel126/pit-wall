import 'server-only'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gunzip } from 'node:zlib'
import { hasHistorySeason } from '@/lib/history-source'
import type { JolpicaConstructorStanding, JolpicaDriverStanding, JolpicaRace, JolpicaQualifyingRace, JolpicaResult } from '@/types/jolpica'

interface ArchivedRace { race: JolpicaRace; Results: JolpicaResult[]; SprintResults: JolpicaResult[]; QualifyingResults: JolpicaQualifyingRace['QualifyingResults'] }
interface ArchivedSeason {
  season: number
  races: ArchivedRace[]
  drivers: JolpicaDriverStanding[]
  constructors: JolpicaConstructorStanding[]
}

const unzip = promisify(gunzip)
const cache = new Map<number, Promise<ArchivedSeason>>()

export function getHistorySeason(season: number): Promise<ArchivedSeason> {
  if (!hasHistorySeason(season)) throw new Error('Season is outside the completed archive')
  const existing = cache.get(season)
  if (existing) return existing
  const request = (async () => {
    const compressed = await readFile(join(process.cwd(), 'data', 'history', `${season}.json.gz`))
    const raw = await unzip(compressed, { maxOutputLength: 4 * 1024 * 1024 })
    const data = JSON.parse(raw.toString('utf8')) as ArchivedSeason
    if (data.season !== season || !Array.isArray(data.races) || !Array.isArray(data.drivers) || !Array.isArray(data.constructors)) throw new Error('Invalid historical season archive')
    return data
  })()
  if (cache.size >= 8) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(season, request)
  request.catch(() => { if (cache.get(season) === request) cache.delete(season) })
  return request
}
