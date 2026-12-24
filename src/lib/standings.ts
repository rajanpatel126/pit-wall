import { JOLPICA_BASE, upstreamJson } from '@/lib/upstream'
import type { JolpicaConstructorStanding, JolpicaDriverStanding, JolpicaResponse } from '@/types/jolpica'
import { hasHistorySeason } from '@/lib/history-source'
import { getHistorySeason } from '@/lib/history'

async function readStandings<T>(season: number, endpoint: string, select: (data: JolpicaResponse) => T[], identity: (row: T) => string): Promise<T[]> {
  const results: T[] = []
  const seen = new Set<string>()
  let expectedTotal: number | undefined
  const deadline = AbortSignal.timeout(25_000)
  for (let offset = 0; offset < 500;) {
    const data = await upstreamJson<JolpicaResponse>(`${JOLPICA_BASE}/${season}/${endpoint}.json${offset ? `?offset=${offset}` : ''}`, 600, deadline)
    const total = Number(data.MRData.total)
    const page = select(data)
    if (!Array.isArray(page) || !/^\d+$/.test(data.MRData.total) || !Number.isInteger(total) || total > 500 || Number(data.MRData.offset) !== offset || (expectedTotal !== undefined && expectedTotal !== total) || results.length + page.length > total) throw new Error('Invalid standings response')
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
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row.Driver?.driverId !== 'string' || typeof row.Driver.givenName !== 'string' || typeof row.Driver.familyName !== 'string' || !Array.isArray(row.Constructors) || !Number.isFinite(Number(row.points)) || !Number.isInteger(Number(row.position)))) throw new Error('Invalid driver standings')
    return rows
  }, row => row.Driver.driverId)
}

export function getConstructorStandings(season: number): Promise<JolpicaConstructorStanding[]> {
  if (hasHistorySeason(season)) return getHistorySeason(season).then(data => data.constructors)
  return readStandings(season, 'constructorstandings', data => {
    const rows = data.MRData.StandingsTable?.StandingsLists[0]?.ConstructorStandings ?? []
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row.Constructor?.constructorId !== 'string' || typeof row.Constructor?.name !== 'string' || !Number.isFinite(Number(row.points)) || !Number.isInteger(Number(row.position)))) throw new Error('Invalid constructor standings')
    return rows
  }, row => row.Constructor.constructorId)
}
