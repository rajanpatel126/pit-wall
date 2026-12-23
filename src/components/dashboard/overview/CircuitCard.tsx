'use client'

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

async function fetchCircuitPath(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error('Circuit unavailable')
  const coordinates = extractCoords(await response.json())
  const path = coordinates ? coordsToPath(coordinates) : ''
  if (!path) throw new Error('Invalid circuit geometry')
  return path
}

export default function CircuitCard({ race }: CircuitCardProps) {
  const { accentColour } = usePitWallStore()
  const reduce = useReducedMotion()
  const file = Object.hasOwn(CIRCUIT_GEO, race.Circuit.circuitId) ? CIRCUIT_GEO[race.Circuit.circuitId] : undefined
  const { data: path, error } = useSWR(file ? `https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits/${file}.geojson` : null, fetchCircuitPath, { revalidateOnFocus: false })
  const failed = !file || Boolean(error)
  const rows = [
    { label: 'Circuit', value: race.Circuit.circuitName },
    { label: 'Location', value: race.Circuit.Location.locality },
    { label: 'Round', value: race.round },
    { label: 'Race Date', value: formatRaceDate(race.date) },
  ]

  return (
    <div className="rounded-xl p-5 md:p-6 h-full bg-white/[0.03] border border-white/[0.07]">
      <div className="text-xs uppercase tracking-widest mb-3 text-white/45 font-cb">
        {race?.Circuit?.circuitName ?? 'Circuit'}
      </div>

      {/* Real circuit outline — drawn on, accent car follows the true path */}
      {path && !failed && (
        <div className="w-full mb-4 rounded-lg overflow-hidden bg-white/[0.03]">
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full" style={{ display: 'block', height: 'auto' }}>
            {/* faint guide */}
            <path d={path} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" />
            {/* drawn outline */}
            <motion.path
              d={path}
              fill="none"
              stroke={accentColour}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: reduce ? 1 : 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: reduce ? 0 : 3.4, ease: 'easeInOut' }}
              style={{ filter: `drop-shadow(0 0 6px ${accentColour}88)` }}
            />
            {/* parade of cars — one per team, varied lap times so they overtake */}
            {PARADE.map(({ colour, duration }, i) => (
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

      {failed && <p className="text-xs text-white/60 mb-4">Circuit map unavailable.</p>}
      {path && !failed && <p className="text-xs text-white/50 mb-4">Illustrative circuit animation</p>}

      {/* graceful fallback while loading / when no geometry mapped */}
      {!path && !failed && (
        <div className="w-full h-24 mb-4 rounded-lg flex items-center justify-center bg-white/[0.03]">
          <span className="text-[10px] text-white/20 font-cb">
            mapping circuit…
          </span>
        </div>
      )}

      <div className="space-y-2">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex justify-between items-start gap-2">
            <span className="text-xs uppercase tracking-wider flex-none text-white/45 font-cb">
              {label}
            </span>
            <span className="text-sm text-right font-medium tnum text-white/90 font-cb">
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
