import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

// Input is the extracted, checksum-verified F1DB JSON-splitted release.
const source = process.argv[2]
if (!source) throw new Error('Usage: node scripts/import-history.mjs <extracted F1DB directory>')
const release = 'v2026.23.0'
const lastYear = 2026
const destination = new URL('../data/history/', import.meta.url)
const read = async name => JSON.parse(await readFile(join(source, `f1db-${name}.json`), 'utf8'))
const [raceRows, drivers, constructors, countries, circuits, grandsPrix, seasonDrivers, seasonConstructors, driverStandings, constructorStandings, raceResults, sprintResults, qualifyingResults, fastestLaps, engines] = await Promise.all([
  'races', 'drivers', 'constructors', 'countries', 'circuits', 'grands-prix', 'seasons-drivers', 'seasons-constructors', 'seasons-driver-standings', 'seasons-constructor-standings', 'races-race-results', 'races-sprint-race-results', 'races-qualifying-results', 'races-fastest-laps', 'engine-manufacturers',
].map(read))

const index = rows => new Map(rows.map(row => [row.id, row]))
const byYear = rows => Map.groupBy(rows, row => row.year)
const byRace = rows => Map.groupBy(rows, row => row.raceId)
const countryById = index(countries), circuitById = index(circuits), gpById = index(grandsPrix), engineById = index(engines)
const latestDrivers = new Set(driverStandings.filter(row => row.year === lastYear).map(row => row.driverId))
const driverById = new Map(drivers.map(driver => [driver.id, {
  driverId: driver.id, permanentNumber: driver.permanentNumber == null ? '' : String(driver.permanentNumber), code: driver.abbreviation ?? '',
  givenName: driver.firstName, familyName: driver.lastName, nationality: countryById.get(driver.nationalityCountryId)?.demonym ?? '',
  profileCode: latestDrivers.has(driver.id) ? driver.abbreviation : null,
  careerWins: driver.totalRaceWins, careerPoles: driver.totalPolePositions,
}]))

const constructorAliases = { 'red-bull': 'red_bull', 'racing-bulls': 'rb', 'aston-martin': 'aston_martin' }
const constructorById = new Map(constructors.map(team => [team.id, {
  constructorId: constructorAliases[team.id] ?? team.id.replaceAll('-', '_'), name: team.name, nationality: countryById.get(team.countryId)?.demonym ?? '',
}]))
const circuitAliases = {
  melbourne: 'albert_park', montreal: 'villeneuve', 'mexico-city': 'rodriguez', 'las-vegas': 'vegas', lusail: 'losail', 'marina-bay': 'marina_bay',
  'spa-francorchamps': 'spa', spielberg: 'red_bull_ring', 'yas-marina': 'yas_marina', 'buenos-aires': 'galvez', 'paul-ricard': 'ricard',
}
const countryNames = { 'united-states-of-america': 'USA', 'united-arab-emirates': 'UAE' }
const stringify = value => value == null ? '' : String(value)
const utc = time => time ? `${time}:00Z` : undefined
const session = (date, time) => date ? { date, time: utc(time) ?? '' } : undefined
const toRace = row => {
  const circuit = circuitById.get(row.circuitId), gp = gpById.get(row.grandPrixId)
  if (!circuit || !gp) throw new Error(`Unknown circuit or Grand Prix for race ${row.id}`)
  return {
    season: String(row.year), round: String(row.round), raceName: gp.fullName, date: row.date, time: utc(row.time),
    layout: { id: row.circuitLayoutId, lengthKm: row.courseLength, turns: row.turns, laps: row.laps, distanceKm: row.distance },
    Circuit: { circuitId: circuitAliases[circuit.id] ?? circuit.id.replaceAll('-', '_'), circuitName: circuit.fullName, Location: { lat: stringify(circuit.latitude), long: stringify(circuit.longitude), locality: circuit.placeName, country: countryNames[circuit.countryId] ?? countryById.get(circuit.countryId)?.name ?? '' } },
    FirstPractice: session(row.freePractice1Date, row.freePractice1Time), SecondPractice: session(row.freePractice2Date, row.freePractice2Time), ThirdPractice: session(row.freePractice3Date, row.freePractice3Time),
    Qualifying: session(row.qualifyingDate, row.qualifyingTime), Sprint: session(row.sprintRaceDate, row.sprintRaceTime),
    ...(row.year === 2023 ? { SprintShootout: session(row.sprintQualifyingDate, row.sprintQualifyingTime) } : { SprintQualifying: session(row.sprintQualifyingDate, row.sprintQualifyingTime) }),
  }
}
const resultRows = byRace(raceResults), sprintRows = byRace(sprintResults), qualifyingRows = byRace(qualifyingResults), lapRows = byRace(fastestLaps)
const standingsDrivers = byYear(driverStandings), standingsConstructors = byYear(constructorStandings), winsDrivers = byYear(seasonDrivers), winsConstructors = byYear(seasonConstructors)
const racesByYear = byYear(raceRows)
const mappedResult = (row, lap) => {
  const Driver = driverById.get(row.driverId), Constructor = constructorById.get(row.constructorId)
  if (!Driver || !Constructor) throw new Error(`Unknown driver or constructor in race ${row.raceId}`)
  const time = row.time ?? row.gap
  const millis = row.time != null ? row.timeMillis : row.gapMillis
  return {
    number: stringify(row.driverNumber), position: String(row.positionNumber ?? row.positionDisplayOrder), positionText: row.positionText,
    points: row.points == null ? null : String(row.points), Driver, Constructor,
    grid: stringify(row.gridPositionNumber), laps: stringify(row.laps), status: row.reasonRetired ?? (row.gapLaps ? `+${row.gapLaps} lap${row.gapLaps === 1 ? '' : 's'}` : /^\d+$/.test(row.positionText) ? 'Classified' : row.positionText),
    ...(time ? { Time: { time, millis: stringify(millis) } } : {}),
    ...(lap?.time && lap.positionNumber ? { FastestLap: { rank: String(lap.positionNumber), lap: stringify(lap.lap), Time: { time: lap.time } } } : {}),
  }
}
const ordered = rows => [...(rows ?? [])].sort((a, b) => a.positionDisplayOrder - b.positionDisplayOrder)

if (Math.max(...racesByYear.keys()) !== lastYear || racesByYear.get(lastYear)?.length !== 23) throw new Error('Unexpected source release: update the pinned release and validation together')
await mkdir(destination, { recursive: true })
for (let year = 1950; year <= lastYear; year++) {
  const rows = racesByYear.get(year)
  if (!rows?.length) throw new Error(`Missing season ${year}`)
  const raceData = rows.map(row => {
    const race = toRace(row)
    const laps = lapRows.get(row.id) ?? []
    const Results = ordered(resultRows.get(row.id)).map(result => mappedResult(result, laps.find(lap => lap.driverId === result.driverId && lap.driverNumber === result.driverNumber)))
    if (!Results.length) throw new Error(`Missing race results for ${year} round ${row.round}`)
    const SprintResults = ordered(sprintRows.get(row.id)).map(result => mappedResult(result))
    const QualifyingResults = ordered(qualifyingRows.get(row.id)).map(result => ({
      position: String(result.positionNumber ?? result.positionDisplayOrder), positionText: result.positionText, number: stringify(result.driverNumber),
      time: result.time ?? undefined, Q1: result.q1 ?? undefined, Q2: result.q2 ?? undefined, Q3: result.q3 ?? undefined,
      Driver: driverById.get(result.driverId), Constructor: constructorById.get(result.constructorId),
    }))
    return { race, Results, SprintResults, QualifyingResults }
  })
  const seasonDriverWins = new Map((winsDrivers.get(year) ?? []).map(row => [row.driverId, row.totalRaceWins]))
  const seasonConstructorWins = new Map((winsConstructors.get(year) ?? []).map(row => [row.constructorId, row.totalRaceWins]))
  const driveTeams = new Map()
  for (const race of raceData) for (const result of race.Results) {
    const teams = driveTeams.get(result.Driver.driverId) ?? new Map()
    // Reinsert to preserve the latest raced constructor at the end of the list.
    teams.delete(result.Constructor.constructorId)
    teams.set(result.Constructor.constructorId, result.Constructor)
    driveTeams.set(result.Driver.driverId, teams)
  }
  const driverRows = ordered(standingsDrivers.get(year)).map(row => ({
    position: String(row.positionNumber ?? row.positionDisplayOrder), positionText: row.positionText, points: String(row.points ?? 0), wins: String(seasonDriverWins.get(row.driverId) ?? 0),
    Driver: driverById.get(row.driverId), Constructors: [...(driveTeams.get(row.driverId)?.values() ?? [])],
  }))
  const constructorRows = ordered(standingsConstructors.get(year))
  const constructorCounts = Map.groupBy(constructorRows, row => row.constructorId)
  const constructorData = constructorRows.map(row => {
    const team = constructorById.get(row.constructorId)
    const distinctEngine = constructorCounts.get(row.constructorId).length > 1
    const Constructor = distinctEngine ? { ...team, constructorId: `${team.constructorId}_${row.engineManufacturerId}`, name: `${team.name}–${engineById.get(row.engineManufacturerId)?.name ?? row.engineManufacturerId}` } : team
    const wins = distinctEngine ? new Set(raceResults.filter(result => result.year === year && result.constructorId === row.constructorId && result.engineManufacturerId === row.engineManufacturerId && result.positionNumber === 1).map(result => result.raceId)).size : seasonConstructorWins.get(row.constructorId) ?? 0
    return { position: String(row.positionNumber ?? row.positionDisplayOrder), positionText: row.positionText, points: String(row.points), wins: String(wins), Constructor }
  })
  if (!driverRows.length || driverRows.some(row => !row.Driver) || constructorData.some(row => !row.Constructor)) throw new Error(`Missing standings metadata for ${year}`)
  const data = { season: year, races: raceData, drivers: driverRows, constructors: constructorData }
  await writeFile(new URL(`${year}.json.gz`, destination), gzipSync(JSON.stringify(data), { level: 9 }))
}
await writeFile(new URL('source.json', destination), JSON.stringify({ source: 'F1DB', release, publishedAt: '2026-12-06T21:45:59Z', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', releaseUrl: `https://github.com/f1db/f1db/releases/tag/${release}`, archiveSha256: '05ed5fda08177dfd69eae523955acbf46c032f5cdf01315388463bcc7f9c681e', firstYear: 1950, lastYear }, null, 2) + '\n')
console.log(`Imported ${lastYear - 1949} completed seasons from F1DB ${release}`)
