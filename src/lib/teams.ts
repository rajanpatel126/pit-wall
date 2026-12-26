import type { FlagCode } from '@/lib/country-flags'
import type { JolpicaDriver } from '@/types/jolpica'

export interface Team {
  id: string
  name: string
  shortName: string
  primary: string
  accent: string
}

export interface Driver {
  code: string
  number: number
  firstName: string
  lastName: string
  teamId: string
  nationality: string
  countryCode: FlagCode
  tagline: string
}

export const TEAMS: Record<string, Team> = {
  ferrari: { id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', primary: '#E8002D', accent: '#FFF200' },
  mercedes: { id: 'mercedes', name: 'Mercedes-AMG Petronas', shortName: 'Mercedes', primary: '#27F4D2', accent: '#C8CCCE' },
  mclaren: { id: 'mclaren', name: 'McLaren F1 Team', shortName: 'McLaren', primary: '#FF8000', accent: '#47C7FC' },
  redbull: { id: 'redbull', name: 'Oracle Red Bull Racing', shortName: 'Red Bull', primary: '#3671C6', accent: '#E30118' },
  astonmartin: { id: 'astonmartin', name: 'Aston Martin Aramco F1', shortName: 'Aston Martin', primary: '#229971', accent: '#CEDC00' },
  alpine: { id: 'alpine', name: 'BWT Alpine F1 Team', shortName: 'Alpine', primary: '#FF87BC', accent: '#0093CC' },
  williams: { id: 'williams', name: 'Atlassian Williams Racing', shortName: 'Williams', primary: '#1868DB', accent: '#FFFFFF' },
  haas: { id: 'haas', name: 'MoneyGram Haas F1 Team', shortName: 'Haas', primary: '#B6BABD', accent: '#E6002B' },
  audi: { id: 'audi', name: 'Audi F1 Team', shortName: 'Audi', primary: '#F50537', accent: '#C0C0C0' },
  racingbulls: { id: 'racingbulls', name: 'Visa Cash App Racing Bulls', shortName: 'Racing Bulls', primary: '#6692FF', accent: '#FFFFFF' },
  cadillac: { id: 'cadillac', name: 'Cadillac F1 Team', shortName: 'Cadillac', primary: '#C9A24B', accent: '#2E4FA0' },
}

export const DRIVERS: Driver[] = [
  { code: 'VER', number: 3, firstName: 'Max', lastName: 'Verstappen', teamId: 'redbull', nationality: 'Dutch', countryCode: 'nl', tagline: 'Red Bull Racing · Milton Keynes · Four-time champion' },
  { code: 'HAD', number: 6, firstName: 'Isack', lastName: 'Hadjar', teamId: 'redbull', nationality: 'French', countryCode: 'fr', tagline: 'Red Bull Racing · Milton Keynes · Rookie sensation' },
  { code: 'LEC', number: 16, firstName: 'Charles', lastName: 'Leclerc', teamId: 'ferrari', nationality: 'Monégasque', countryCode: 'mc', tagline: 'Scuderia Ferrari · Maranello · Monaco\'s finest' },
  { code: 'HAM', number: 44, firstName: 'Lewis', lastName: 'Hamilton', teamId: 'ferrari', nationality: 'British', countryCode: 'gb', tagline: 'Scuderia Ferrari · Maranello · Seven-time legend' },
  { code: 'NOR', number: 4, firstName: 'Lando', lastName: 'Norris', teamId: 'mclaren', nationality: 'British', countryCode: 'gb', tagline: 'McLaren · Woking · Papaya revolution' },
  { code: 'PIA', number: 81, firstName: 'Oscar', lastName: 'Piastri', teamId: 'mclaren', nationality: 'Australian', countryCode: 'au', tagline: 'McLaren · Woking · Rising star from down under' },
  { code: 'RUS', number: 63, firstName: 'George', lastName: 'Russell', teamId: 'mercedes', nationality: 'British', countryCode: 'gb', tagline: 'Mercedes · Brackley · Mr. Saturday' },
  { code: 'ANT', number: 12, firstName: 'Andrea Kimi', lastName: 'Antonelli', teamId: 'mercedes', nationality: 'Italian', countryCode: 'it', tagline: 'Mercedes · Brackley · Bologna\'s prodigy' },
  { code: 'ALO', number: 14, firstName: 'Fernando', lastName: 'Alonso', teamId: 'astonmartin', nationality: 'Spanish', countryCode: 'es', tagline: 'Aston Martin · Silverstone · El Plan eternal' },
  { code: 'STR', number: 18, firstName: 'Lance', lastName: 'Stroll', teamId: 'astonmartin', nationality: 'Canadian', countryCode: 'ca', tagline: 'Aston Martin · Silverstone · Green machine' },
  { code: 'GAS', number: 10, firstName: 'Pierre', lastName: 'Gasly', teamId: 'alpine', nationality: 'French', countryCode: 'fr', tagline: 'Alpine · Enstone · Tricolore warrior' },
  { code: 'COL', number: 43, firstName: 'Franco', lastName: 'Colapinto', teamId: 'alpine', nationality: 'Argentine', countryCode: 'ar', tagline: 'Alpine · Enstone · Argentina\'s charger' },
  { code: 'ALB', number: 23, firstName: 'Alexander', lastName: 'Albon', teamId: 'williams', nationality: 'Thai', countryCode: 'th', tagline: 'Williams · Grove · Thai-British force' },
  { code: 'SAI', number: 55, firstName: 'Carlos', lastName: 'Sainz', teamId: 'williams', nationality: 'Spanish', countryCode: 'es', tagline: 'Williams · Grove · Smooth operator' },
  { code: 'OCO', number: 31, firstName: 'Esteban', lastName: 'Ocon', teamId: 'haas', nationality: 'French', countryCode: 'fr', tagline: 'Haas · Kannapolis · Fighting spirit' },
  { code: 'CAM', number: 51, firstName: 'Rafael', lastName: 'Câmara', teamId: 'haas', nationality: 'Brazilian', countryCode: 'br', tagline: 'Haas F1 Team · Brazil' },
  { code: 'BEA', number: 87, firstName: 'Oliver', lastName: 'Bearman', teamId: 'haas', nationality: 'British', countryCode: 'gb', tagline: 'Haas · Kannapolis · Essex express' },
  { code: 'HUL', number: 27, firstName: 'Nico', lastName: 'Hülkenberg', teamId: 'audi', nationality: 'German', countryCode: 'de', tagline: 'Audi · Hinwil · The Hulk endures' },
  { code: 'BOR', number: 5, firstName: 'Gabriel', lastName: 'Bortoleto', teamId: 'audi', nationality: 'Brazilian', countryCode: 'br', tagline: 'Audi · Hinwil · Senna\'s nation reborn' },
  { code: 'LAW', number: 30, firstName: 'Liam', lastName: 'Lawson', teamId: 'racingbulls', nationality: 'New Zealander', countryCode: 'nz', tagline: 'Racing Bulls · Faenza · Kiwi charger' },
  { code: 'LIN', number: 41, firstName: 'Arvid', lastName: 'Lindblad', teamId: 'racingbulls', nationality: 'British', countryCode: 'gb', tagline: 'Racing Bulls · Faenza · Swedish-British talent' },
  { code: 'PER', number: 11, firstName: 'Sergio', lastName: 'Pérez', teamId: 'cadillac', nationality: 'Mexican', countryCode: 'mx', tagline: 'Cadillac · Banbury · Mexico\'s hero returns' },
  { code: 'BOT', number: 77, firstName: 'Valtteri', lastName: 'Bottas', teamId: 'cadillac', nationality: 'Finnish', countryCode: 'fi', tagline: 'Cadillac · Banbury · To whom it may concern' },
]

// Keep former favorites in the catalog for existing browser profiles.
// Confirmed 2027 lineup: https://www.formula1.com/en/latest/article/2027-f1-line-ups-confirmed-in-full-who-is-on-the-grid-for-next-season.4CSw0BzYUotJ459iJ8jEGX.4CSw0BzYUotJ459iJ8jEGX
export function driverNumberForSeason(driver: Driver, season: number): number | null {
  if (season === 2026) return driver.code === 'NOR' ? 1 : driver.number
  if (season === 2027) {
    if (driver.code === 'OCO') return null
    const numbers: Record<string, number> = { ANT: 1, CAM: 50, NOR: 4, VER: 3 }
    return numbers[driver.code] ?? driver.number
  }
  return null
}

export function selectableDrivers(season: number): Driver[] {
  return DRIVERS.filter(driver => season >= 2027 ? driver.code !== 'OCO' : true)
    .map(driver => ({ ...driver, number: driverNumberForSeason(driver, season) ?? driver.number }))
}

export function getTeamByDriverCode(code: string): Team | undefined {
  const driver = DRIVERS.find(d => d.code === code)
  if (!driver) return undefined
  return TEAMS[driver.teamId]
}

export function getAccentColour(teamId: string): string {
  return Object.hasOwn(TEAMS, teamId) ? TEAMS[teamId].primary : '#E30118'
}

// Jolpica/Ergast constructorIds don't all match our team ids (e.g. red_bull, aston_martin, rb).
const CONSTRUCTOR_ID_ALIASES: Record<string, string> = {
  red_bull: 'redbull',
  aston_martin: 'astonmartin',
  rb: 'racingbulls',
  racing_bulls: 'racingbulls',
  sauber: 'audi',
  kick_sauber: 'audi',
}

export function teamFromConstructorId(constructorId?: string): Team | undefined {
  if (!constructorId) return undefined
  const id = Object.hasOwn(CONSTRUCTOR_ID_ALIASES, constructorId) ? CONSTRUCTOR_ID_ALIASES[constructorId] : constructorId
  return Object.hasOwn(TEAMS, id) ? TEAMS[id] : undefined
}

export function constructorColour(constructorId?: string): string {
  return teamFromConstructorId(constructorId)?.primary ?? '#FFFFFF'
}

export function historicalConstructorColour(constructorId: string, season: number) {
  if (constructorId === 'alphatauri') return '#5E8FAA'
  if (constructorId === 'alfa_romeo') return '#C92D4B'
  if (season < 2026 && ['sauber', 'kick_sauber'].includes(constructorId)) return '#52E252'
  return teamFromConstructorId(constructorId)?.primary
}
// Archive abbreviations can be reused by unrelated historical drivers.
export function isProfileDriver(driver: JolpicaDriver | undefined, code: string): boolean {
  if (!driver || !code) return false
  return driver.profileCode === undefined ? driver.code === code : driver.profileCode === code
}

export function resolveDriverCode<T extends { Driver: JolpicaDriver }>(rows: T[], code: string): T | undefined {
  if (DRIVERS.some(driver => driver.code === code)) return rows.find(row => isProfileDriver(row.Driver, code))
  const matches = rows.filter(row => row.Driver.code === code)
  return matches.length === 1 ? matches[0] : undefined
}
