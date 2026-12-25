'use client'

import { teamText } from '@/lib/theme'
import { useCircuitLayout } from '@/lib/use-circuit-layout'
import type { JolpicaRace } from '@/types/jolpica'
import { formatRaceDate } from '@/lib/race-time'
import { motion, useReducedMotion } from 'framer-motion'
import { usePitWallStore } from '@/lib/store'
import { TEAMS } from '@/lib/teams'

interface CircuitCardProps {
  race: JolpicaRace
  compact?: boolean
}

// One car per team, each in its own colour — a parade circulating the lap.
// Varied lap times so cars catch and overtake each other.
const PARADE = Object.values(TEAMS).map((t, i) => ({
  colour: t.primary,
  duration: 8 + ((i * 1.9) % 6), // 8–14s, deterministic spread
}))

export default function CircuitCard({ race, compact = false }: CircuitCardProps) {
  const { accentColour } = usePitWallStore()
  const reduce = useReducedMotion()
  const { exact, reference, layout, path, failed, viewBox } = useCircuitLayout(race)
  const rows = [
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
    <div className={compact ? 'min-w-0' : 'grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:items-center'}>
      <div className="min-w-0">
        {!compact && <h3 className="mb-2 text-sm font-semibold">{race.Circuit.circuitName}</h3>}

        {path && !failed && (
          <div className="w-full rounded-lg overflow-hidden bg-surface">
            <svg role="img" aria-label={exact ? `${race.Circuit.circuitName} ${race.season} historical layout` : `${race.Circuit.circuitName} reference layout`} viewBox={viewBox} className={`w-full block ${compact ? 'h-36 lg:h-40' : 'h-56'}`}>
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
                initial={{ pathLength: reduce || compact ? 1 : 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: reduce || compact ? 0 : 3.4, ease: 'easeInOut' }}
                style={compact ? undefined : { filter: `drop-shadow(0 0 6px ${accentColour}88)` }}
              />
              {/* parade of cars — one per team, varied lap times so they overtake */}
              {!compact && !exact && !reduce && PARADE.map(({ colour, duration }, i) => (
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

        {failed && <p className="text-xs text-ink-muted mt-3">Circuit map unavailable.</p>}
        {!compact && exact && <p className="text-xs text-ink-muted mt-3">Layout used in {race.season}. Geometry by Jules Roy and F1DB contributors (<a href="https://github.com/f1db/f1db/tree/v2026.23.0/src/assets/circuits" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">source</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">CC BY 4.0</a>).</p>}
        {!compact && path && !exact && !failed && <p className="text-xs text-ink-muted mt-3">Reference layout and illustrative animation. Track configuration and length may vary by season. <a href="https://github.com/bacinger/f1-circuits" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Circuit data source</a></p>}

        {/* graceful fallback while loading / when no geometry mapped */}
        {!path && !failed && (
          <div className="w-full h-24 mb-4 rounded-lg flex items-center justify-center bg-white/[0.03]">
            <span className="text-[10px] text-ink-muted">
              mapping circuit…
            </span>
          </div>
        )}
      </div>
      {!compact && (
        <dl className="grid grid-cols-2 gap-2 sm:gap-3">
          {rows.map(({ label, value }) => (
            <div key={label} className="min-w-0 rounded-lg bg-surface px-3 py-2 sm:px-4 sm:py-3">
              <dt className="text-xs text-ink-muted">
                {label}
              </dt>
              <dd className="mt-1 text-sm font-semibold tnum text-ink-secondary wrap-anywhere">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
