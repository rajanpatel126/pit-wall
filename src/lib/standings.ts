import { JOLPICA_BASE, upstreamJson } from '@/lib/upstream'
import type { JolpicaConstructorStanding, JolpicaDriverStanding, JolpicaResponse } from '@/types/jolpica'
import { hasHistorySeason } from '@/lib/history-source'
import { getHistorySeason } from '@/lib/history'
import { finiteNumericText } from '@/lib/result-pages'

function validStandingNumbers(row: { points: unknown; position: unknown; wins: unknown }): boolean {
  return finiteNumericText(row.points) && finiteNumericText(row.position) && Number.isSafeInteger(Number(row.position)) && Number(row.position) > 0 && finiteNumericText(row.wins) && Number.isSafeInteger(Number(row.wins)) && Number(row.wins) >= 0
}

async function readStandings<T>(season: number, endpoint: string, select: (data: JolpicaResponse) => T[], identity: (row: T) => string): Promise<T[]> {
  const results: T[] = []
  const seen = new Set<string>()
  let expectedTotal: number | undefined
  const deadline = AbortSignal.timeout(25_000)
  for (let offset = 0; offset < 500;) {
    const data = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/${endpoint}.json${offset ? `?offset=${offset}` : ''}`, 600, deadline)
    const total = Number(data.MRData.total)
    const page = select(data)
    if (!Array.isArray(page) || typeof data.MRData.total !== 'string' || !/^\d+$/.test(data.MRData.total) || !Number.isInteger(total) || total > 500 || typeof data.MRData.offset !== 'string' || !/^\d+$/.test(data.MRData.offset) || Number(data.MRData.offset) !== offset || (expectedTotal !== undefined && expectedTotal !== total) || results.length + page.length > total) throw new Error('Invalid standings response')
    expectedTotal = total
    for (const row of page) {
      const key = identity(row)
      if (seen.has(key)) throw new Error('Duplicate standings entry')
      seen.add(key)
    }
    results.push(...page)
    if (results.length === total) return results
    if (!page.length) throw new Error('Incomplete standings')
    offset += page.length
  }
  throw new Error('Standings pagination limit exceeded')
}

export function getDriverStandings(season: number): Promise<JolpicaDriverStanding[]> {
  if (hasHistorySeason(season)) return getHistorySeason(season).then(data => data.drivers)
  return readStandings(season, 'driverstandings', data => {
    const rows = data.MRData.StandingsTable?.StandingsLists[0]?.DriverStandings ?? []
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row.Driver?.driverId !== 'string' || !row.Driver.driverId || typeof row.Driver.givenName !== 'string' || typeof row.Driver.familyName !== 'string' || !Array.isArray(row.Constructors) || row.Constructors.some(team => typeof team?.constructorId !== 'string' || typeof team.name !== 'string') || !validStandingNumbers(row))) throw new Error('Invalid driver standings')
    return rows
  }, row => row.Driver.driverId)
}

export function getConstructorStandings(season: number): Promise<JolpicaConstructorStanding[]> {
  if (hasHistorySeason(season)) return getHistorySeason(season).then(data => data.constructors)
  return readStandings(season, 'constructorstandings', data => {
    const rows = data.MRData.StandingsTable?.StandingsLists[0]?.ConstructorStandings ?? []
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row.Constructor?.constructorId !== 'string' || !row.Constructor.constructorId || typeof row.Constructor?.name !== 'string' || !validStandingNumbers(row))) throw new Error('Invalid constructor standings')
    return rows
  }, row => row.Constructor.constructorId)
}
