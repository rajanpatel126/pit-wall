import useSWR from 'swr'
import type { JolpicaRace } from '@/types/jolpica'

// Jolpica circuitId → bacinger/f1-circuits filename
const CIRCUIT_GEO: Record<string, string> = {
  albert_park: 'au-1953', shanghai: 'cn-2004', suzuka: 'jp-1962', bahrain: 'bh-2002',
  jeddah: 'sa-2021', miami: 'us-2022', imola: 'it-1953', monaco: 'mc-1929',
  catalunya: 'es-1991', madring: 'es-2026', madrid: 'es-2026', portimao: 'pt-2008', istanbul: 'tr-2005', villeneuve: 'ca-1978', red_bull_ring: 'at-1969', silverstone: 'gb-1948',
  hungaroring: 'hu-1986', spa: 'be-1925', zandvoort: 'nl-1948', monza: 'it-1922',
  baku: 'az-2016', marina_bay: 'sg-2008', austin: 'us-2012', rodriguez: 'mx-1962',
  interlagos: 'br-1940', vegas: 'us-2023', losail: 'qa-2004', yas_marina: 'ae-2009',
  galvez: 'ar-1952', jacarepagua: 'br-1977', hockenheimring: 'de-1932', nurburgring: 'de-1927',
  magny_cours: 'fr-1960', ricard: 'fr-1969', mugello: 'it-1914', sepang: 'my-1999',
  estoril: 'pt-1972', sochi: 'ru-2014', indianapolis: 'us-1909', watkins_glen: 'us-1956', kyalami: 'za-1961',
}

const VB_W = 300
const VB_H = 175
const PAD = 12

// Project [lon,lat] coordinates into an SVG path string fitted to the viewBox.
function coordsToPath(coords: [number, number][]): string {
  const lons = coords.map(c => c[0])
  const lats = coords.map(c => c[1])
  const minLon = Math.min(...lons), maxLon = Math.max(...lons)
  const minLat = Math.min(...lats), maxLat = Math.max(...lats)
  const centerLat = ((minLat + maxLat) / 2) * (Math.PI / 180)
  const kx = Math.cos(centerLat) // longitude degrees are shorter away from equator
  const gw = (maxLon - minLon) * kx
  const gh = maxLat - minLat
  if (gw === 0 || gh === 0) return ''
  const scale = Math.min((VB_W - 2 * PAD) / gw, (VB_H - 2 * PAD) / gh)
  const offX = (VB_W - gw * scale) / 2
  const offY = (VB_H - gh * scale) / 2

  const pts = coords.map(([lon, lat]) => {
    const x = offX + (lon - minLon) * kx * scale
    const y = VB_H - (offY + (lat - minLat) * scale) // invert Y for SVG
    return `${x.toFixed(2)} ${y.toFixed(2)}`
  })
  return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`
}

function isCoordinate(value: unknown): value is [number, number] {
  return Array.isArray(value) && value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number' && Number.isFinite(value[0]) && Number.isFinite(value[1]) && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90
}

function extractCoords(geo: unknown): [number, number][] | null {
  if (!geo || typeof geo !== 'object' || !('features' in geo) || !Array.isArray(geo.features)) return null
  for (const feature of geo.features) {
    if (!feature || typeof feature !== 'object' || !('geometry' in feature)) continue
    const geometry: unknown = feature.geometry
    if (!geometry || typeof geometry !== 'object' || !('type' in geometry) || !('coordinates' in geometry)) continue
    const coords = geometry.type === 'LineString' ? geometry.coordinates : geometry.type === 'MultiLineString' && Array.isArray(geometry.coordinates) ? geometry.coordinates.flat() : null
    if (Array.isArray(coords) && coords.length >= 2 && coords.length <= 20000 && coords.every(isCoordinate)) return coords
  }
  return null
}

interface CircuitReference {
  path: string
  length: number | null
  altitude: number | null
  firstGrandPrix: number | null
}

interface ExactLayout { path: string; transform: string | null }

async function fetchExactLayout(url: string): Promise<ExactLayout> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error('Historical layout unavailable')
  const data: unknown = await response.json()
  if (!data || typeof data !== 'object' || !('path' in data) || typeof data.path !== 'string' || data.path.length > 20_000 || !/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(data.path)) throw new Error('Invalid historical geometry')
  const transform = 'transform' in data ? data.transform : null
  if (transform !== null && (typeof transform !== 'string' || !/^translate\([-+\d.eE,\s]+\)$/.test(transform))) throw new Error('Invalid historical geometry transform')
  return { path: data.path, transform }
}

async function fetchCircuitReference(url: string): Promise<CircuitReference> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error('Circuit unavailable')
  const geo = await response.json()
  const coordinates = extractCoords(geo)
  const path = coordinates ? coordsToPath(coordinates) : ''
  if (!path) throw new Error('Invalid circuit geometry')
  const properties = geo.features[0]?.properties
  const numeric = (value: unknown, min: number, max: number) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : null
  return { path, length: numeric(properties?.length, 1000, 30_000), altitude: numeric(properties?.altitude, -500, 5000), firstGrandPrix: numeric(properties?.firstgp, 1950, 2100) }
}

export function useCircuitLayout(race: JolpicaRace) {
  const file = Object.hasOwn(CIRCUIT_GEO, race.Circuit.circuitId) ? CIRCUIT_GEO[race.Circuit.circuitId] : undefined
  const candidate = race.layout
  const layout = candidate && /^[a-z0-9-]{1,80}$/.test(candidate.id) && [candidate.lengthKm, candidate.turns, candidate.laps, candidate.distanceKm].every(value => Number.isFinite(value) && value > 0) ? candidate : undefined
  const layoutId = layout?.id ?? null
  const { data: exact, error: layoutError } = useSWR(layoutId ? `/circuit-layouts/${layoutId}.json` : null, fetchExactLayout, { revalidateOnFocus: false, revalidateIfStale: false, errorRetryCount: 1 })
  const { data: reference, error } = useSWR((!layoutId || layoutError) && file ? `/circuits/${file}.geojson` : null, fetchCircuitReference, { revalidateOnFocus: false, revalidateIfStale: false })
  const path = exact?.path ?? reference?.path
  const failed = !path && (!layoutId || Boolean(layoutError)) && (!file || Boolean(error))
  const viewBox = exact ? '0 0 500 500' : `0 0 ${VB_W} ${VB_H}`
  return { exact, reference, layout, path, failed, viewBox }
}
