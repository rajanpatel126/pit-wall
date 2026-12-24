'use client'

import { teamText } from '@/lib/theme'
import useSWR from 'swr'
import type { JolpicaRace } from '@/types/jolpica'
import { formatRaceDate } from '@/lib/race-time'
import { motion, useReducedMotion } from 'framer-motion'
import { usePitWallStore } from '@/lib/store'
import { TEAMS } from '@/lib/teams'

interface CircuitCardProps {
  race: JolpicaRace
}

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

// One car per team, each in its own colour — a parade circulating the lap.
// Varied lap times so cars catch and overtake each other.
const PARADE = Object.values(TEAMS).map((t, i) => ({
  colour: t.primary,
  duration: 8 + ((i * 1.9) % 6), // 8–14s, deterministic spread
}))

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

export default function CircuitCard({ race }: CircuitCardProps) {
  const { accentColour } = usePitWallStore()
  const reduce = useReducedMotion()
  const file = Object.hasOwn(CIRCUIT_GEO, race.Circuit.circuitId) ? CIRCUIT_GEO[race.Circuit.circuitId] : undefined
  const candidate = race.layout
  const layout = candidate && /^[a-z0-9-]{1,80}$/.test(candidate.id) && [candidate.lengthKm, candidate.turns, candidate.laps, candidate.distanceKm].every(value => Number.isFinite(value) && value > 0) ? candidate : undefined
  const layoutId = layout?.id ?? null
  const { data: exact, error: layoutError } = useSWR(layoutId ? `/circuit-layouts/${layoutId}.json` : null, fetchExactLayout, { revalidateOnFocus: false, revalidateIfStale: false, errorRetryCount: 1 })
  const { data: reference, error } = useSWR((!layoutId || layoutError) && file ? `/circuits/${file}.geojson` : null, fetchCircuitReference, { revalidateOnFocus: false, revalidateIfStale: false })
  const path = exact?.path ?? reference?.path
  const failed = !path && (!layoutId || Boolean(layoutError)) && (!file || Boolean(error))
  const rows = [
    { label: 'Circuit', value: race.Circuit.circuitName },
    { label: 'Location', value: race.Circuit.Location.locality },
    { label: 'Round', value: race.round },
    { label: 'Race Date', value: formatRaceDate(race.localDate ?? race.date) },
    ...(layout ? [
      { label: 'Course length', value: `${layout.lengthKm.toFixed(3)} km` },
      { label: 'Turns', value: String(layout.turns) },
      { label: 'Race laps', value: String(layout.laps) },
      { label: 'Race distance', value: `${layout.distanceKm.toFixed(3)} km` },
    ] : reference?.length != null ? [{ label: 'Reference length', value: `${(reference.length / 1000).toFixed(3)} km` }] : []),
    ...(reference?.altitude != null ? [{ label: 'Approx. altitude', value: `${reference.altitude} m` }] : []),
    ...(reference?.firstGrandPrix != null ? [{ label: 'First Grand Prix', value: String(reference.firstGrandPrix) }] : []),
  ]

  return (
    <div className="rounded-xl p-5 md:p-6 h-full bg-white/[0.03] border border-white/[0.07]">
      <div className="text-xs uppercase tracking-widest mb-3 text-ink-muted font-cb">
        {race?.Circuit?.circuitName ?? 'Circuit'}
      </div>

      {path && !failed && (
        <div className="w-full mb-4 rounded-lg overflow-hidden bg-white/[0.03]">
          <svg role="img" aria-label={exact ? `${race.Circuit.circuitName} ${race.season} historical layout` : `${race.Circuit.circuitName} reference layout`} viewBox={exact ? '0 0 500 500' : `0 0 ${VB_W} ${VB_H}`} className={`w-full block ${exact ? 'max-h-72' : ''}`}>
            {/* faint guide */}
            <path d={path} transform={exact?.transform ?? undefined} fill="none" stroke="var(--chart-grid)" strokeWidth={exact ? 10 : 4.5} strokeLinejoin="round" strokeLinecap="round" />
            {/* drawn outline */}
            <motion.path
              d={path}
              transform={exact?.transform ?? undefined}
              fill="none"
              stroke={teamText(accentColour)}
              strokeWidth={exact ? 7 : 3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: reduce ? 1 : 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: reduce ? 0 : 3.4, ease: 'easeInOut' }}
              style={{ filter: `drop-shadow(0 0 6px ${accentColour}88)` }}
            />
            {/* parade of cars — one per team, varied lap times so they overtake */}
            {!exact && !reduce && PARADE.map(({ colour, duration }, i) => (
              <circle
                key={i}
                r={2.6}
                fill={colour}
                stroke="rgba(0,0,0,0.4)"
                strokeWidth={0.6}
                style={{
                  offsetPath: `path("${path}")`,
                  offsetRotate: 'auto',
                  animation: reduce ? 'none' : `drive ${duration}s linear infinite`,
                  // negative delay pre-distributes the grid evenly around the track
                  animationDelay: `-${((i / PARADE.length) * duration).toFixed(2)}s`,
                  filter: `drop-shadow(0 0 5px ${colour}dd)`,
                }}
              />
            ))}
          </svg>
        </div>
      )}

      {failed && <p className="text-xs text-ink-muted mb-4">Circuit map unavailable.</p>}
      {exact && <p className="text-xs text-ink-muted mb-4">Layout used in {race.season}. Geometry by Jules Roy and F1DB contributors (<a href="https://github.com/f1db/f1db/tree/v2026.23.0/src/assets/circuits" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">source</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">CC BY 4.0</a>).</p>}
      {path && !exact && !failed && <p className="text-xs text-ink-muted mb-4">Reference layout and illustrative animation. Track configuration and length may vary by season. <a href="https://github.com/bacinger/f1-circuits" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Circuit data source</a></p>}

      {/* graceful fallback while loading / when no geometry mapped */}
      {!path && !failed && (
        <div className="w-full h-24 mb-4 rounded-lg flex items-center justify-center bg-white/[0.03]">
          <span className="text-[10px] text-ink-muted font-cb">
            mapping circuit…
          </span>
        </div>
      )}

      <div className="space-y-2">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex justify-between items-start gap-2">
            <span className="text-xs uppercase tracking-wider flex-none text-ink-muted font-cb">
              {label}
            </span>
            <span className="text-sm text-right font-medium tnum text-ink-secondary font-cb">
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
