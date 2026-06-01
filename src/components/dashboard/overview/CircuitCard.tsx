'use client'

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { usePitWallStore } from '@/lib/store'
import { TEAMS } from '@/lib/teams'

interface CircuitCardProps {
  race: any
}

const CIRCUIT_DATA: Record<string, { lapRecord: string; pole2025: string; laps: number; compounds: string }> = {
  albert_park: { lapRecord: '1:20.235 (Leclerc, 2022)', pole2025: 'Piastri · 1:15.096', laps: 58, compounds: 'C2, C3, C4' },
  shanghai: { lapRecord: '1:32.238 (M. Schumacher, 2004)', pole2025: 'Norris · 1:30.640', laps: 56, compounds: 'C2, C3, C4' },
  suzuka: { lapRecord: '1:30.983 (Hamilton, 2019)', pole2025: 'Verstappen · 1:26.983', laps: 53, compounds: 'C1, C2, C3' },
  bahrain: { lapRecord: '1:31.447 (De La Rosa, 2005)', pole2025: 'Russell · 1:29.319', laps: 57, compounds: 'C1, C2, C3' },
  jeddah: { lapRecord: '1:30.734 (Leclerc, 2022)', pole2025: 'Russell · 1:27.294', laps: 50, compounds: 'C2, C3, C4' },
  miami: { lapRecord: '1:29.708 (Verstappen, 2023)', pole2025: 'Norris · 1:27.641', laps: 57, compounds: 'C2, C3, C4' },
  imola: { lapRecord: '1:15.484 (Hamilton, 2020)', pole2025: 'Norris · 1:14.894', laps: 63, compounds: 'C2, C3, C4' },
  monaco: { lapRecord: '1:12.909 (Leclerc, 2024)', pole2025: 'Leclerc · 1:10.270', laps: 78, compounds: 'C3, C4, C5' },
  catalunya: { lapRecord: '1:16.330 (Verstappen, 2023)', pole2025: 'Leclerc · 1:11.596', laps: 66, compounds: 'C1, C2, C3' },
  villeneuve: { lapRecord: '1:13.078 (Rubens Barrichello, 2004)', pole2025: 'Russell · 1:12.000', laps: 70, compounds: 'C3, C4, C5' },
  red_bull_ring: { lapRecord: '1:05.619 (Verstappen, 2021)', pole2025: 'Norris · 1:03.750', laps: 71, compounds: 'C3, C4, C5' },
  silverstone: { lapRecord: '1:27.097 (Hamilton, 2020)', pole2025: 'Norris · 1:24.848', laps: 52, compounds: 'C1, C2, C3' },
  hungaroring: { lapRecord: '1:16.627 (Hamilton, 2020)', pole2025: 'Piastri · 1:14.570', laps: 70, compounds: 'C2, C3, C4' },
  spa: { lapRecord: '1:41.252 (Bottas, 2018)', pole2025: 'Norris · 1:39.295', laps: 44, compounds: 'C2, C3, C4' },
  zandvoort: { lapRecord: '1:11.097 (Verstappen, 2021)', pole2025: 'Norris · 1:09.294', laps: 72, compounds: 'C2, C3, C4' },
  monza: { lapRecord: '1:21.046 (Rubens Barrichello, 2004)', pole2025: 'Leclerc · 1:19.406', laps: 53, compounds: 'C3, C4, C5' },
  baku: { lapRecord: '1:43.009 (Leclerc, 2019)', pole2025: 'Leclerc · 1:41.365', laps: 51, compounds: 'C2, C3, C4' },
  marina_bay: { lapRecord: '1:35.867 (Leclerc, 2023)', pole2025: 'Norris · 1:33.456', laps: 62, compounds: 'C2, C3, C4' },
  austin: { lapRecord: '1:36.169 (Leclerc, 2019)', pole2025: 'Verstappen · 1:32.330', laps: 56, compounds: 'C1, C2, C3' },
  rodriguez: { lapRecord: '1:17.774 (Bottas, 2021)', pole2025: 'Verstappen · 1:15.567', laps: 71, compounds: 'C3, C4, C5' },
  interlagos: { lapRecord: '1:10.540 (Rubens Barrichello, 2004)', pole2025: 'Norris · 1:09.134', laps: 71, compounds: 'C2, C3, C4' },
  vegas: { lapRecord: '1:35.490 (Leclerc, 2023)', pole2025: 'Leclerc · 1:32.312', laps: 50, compounds: 'C3, C4, C5' },
  losail: { lapRecord: '1:24.319 (Piastri, 2023)', pole2025: 'Norris · 1:22.534', laps: 57, compounds: 'C1, C2, C3' },
  yas_marina: { lapRecord: '1:26.103 (Verstappen, 2021)', pole2025: 'Norris · 1:23.356', laps: 58, compounds: 'C2, C3, C4' },
}

// Jolpica circuitId → bacinger/f1-circuits filename
const CIRCUIT_GEO: Record<string, string> = {
  albert_park: 'au-1953', shanghai: 'cn-2004', suzuka: 'jp-1962', bahrain: 'bh-2002',
  jeddah: 'sa-2021', miami: 'us-2022', imola: 'it-1953', monaco: 'mc-1929',
  catalunya: 'es-1991', villeneuve: 'ca-1978', red_bull_ring: 'at-1969', silverstone: 'gb-1948',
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

function extractCoords(geo: any): [number, number][] | null {
  const feat = geo?.features?.find(
    (f: any) => f?.geometry?.type === 'LineString' || f?.geometry?.type === 'MultiLineString'
  )
  if (!feat) return null
  const g = feat.geometry
  if (g.type === 'LineString') return g.coordinates
  if (g.type === 'MultiLineString') return g.coordinates.flat()
  return null
}

export default function CircuitCard({ race }: CircuitCardProps) {
  const { accentColour } = usePitWallStore()
  const reduce = useReducedMotion()
  const circuitId: string | undefined = race?.Circuit?.circuitId

  const [path, setPath] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setPath(null)
    setFailed(false)
    const file = circuitId ? CIRCUIT_GEO[circuitId] : undefined
    if (!file) {
      setFailed(true)
      return
    }
    const ctrl = new AbortController()
    fetch(`https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits/${file}.geojson`, {
      signal: ctrl.signal,
    })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(geo => {
        const coords = extractCoords(geo)
        const d = coords ? coordsToPath(coords) : ''
        if (d) setPath(d)
        else setFailed(true)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true)
      })
    return () => ctrl.abort()
  }, [circuitId])

  const info = (circuitId ? CIRCUIT_DATA[circuitId] : undefined) ?? {
    lapRecord: '—', pole2025: '—', laps: '—', compounds: '—',
  }

  const rows = [
    { label: 'Lap Record', value: info.lapRecord },
    { label: 'Pole 2025', value: info.pole2025 },
    { label: 'Laps', value: String(info.laps) },
    { label: 'Compounds', value: info.compounds },
    {
      label: 'Race Date',
      value: race?.date
        ? new Date(race.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
        : '—',
    },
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
