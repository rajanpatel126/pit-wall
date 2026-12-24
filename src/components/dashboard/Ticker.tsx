'use client'

import { teamText } from '@/lib/theme'
import useSWR from 'swr'
import { useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Pause, Play } from 'lucide-react'

import { constructorColour } from '@/lib/teams'

import { fetchJson } from '@/lib/api-client'
import { useStatisticsSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { StandingsResponse } from '@/types/jolpica'

export default function Ticker() {
  const { season, upcoming } = useStatisticsSeason()
  const { data } = useSWR(seasonUrl('/api/standings', season), fetchJson<StandingsResponse>, { refreshInterval: 600000 })
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion()

  const drivers = data?.drivers ?? []

  if (drivers.length === 0) {
    return (
      <div className="h-8 flex items-center px-4 bg-surface border-b border-white/[0.06]">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-ink-muted font-cb">
          <span className="w-1 h-1 rounded-full bg-accent" />
          Standings · F1 {season}
        </div>
      </div>
    )
  }

  const still = reduce
  const items = still ? drivers : [...drivers, ...drivers]

  return (
    <div className="h-8 overflow-hidden relative flex items-center bg-surface border-b border-white/[0.06]">
      {/* Live badge */}
      <div className="flex-none flex items-center gap-1.5 px-3 z-10 border-r border-white/[0.08] bg-surface">
        <div className="w-1.5 h-1.5 rounded-full bg-accent" />
        <span className="text-[10px] font-bold tracking-widest uppercase text-accent font-cb">
          {season} {upcoming ? 'Final standings' : 'Standings'}
        </span>
      </div>

      {/* Scrolling items */}
      <div className={`flex-1 min-w-0 ${still ? 'overflow-x-auto' : 'overflow-hidden'}`} tabIndex={still ? 0 : undefined} aria-label="Driver standings ticker">
        <div className={`${still ? '' : 'ticker-track'} flex w-max items-center gap-0`} style={paused && !still ? { animationPlayState: 'paused' } : undefined}>
          {items.map((d, i: number) => {
            const teamColour = constructorColour(d.Constructors?.[0]?.constructorId)

            return (
              <div
                key={`${d.Driver?.code}-${i}`}
                className="flex flex-none items-center gap-2 px-4 border-r border-white/[0.06]"
                aria-hidden={!still && i >= drivers.length ? true : undefined}
              >
                <span className="text-[10px] font-bold w-4 text-right text-ink-muted font-cb">
                  {/^\d+$/.test(d.positionText) ? `P${d.position}` : d.positionText || `P${d.position}`}
                </span>
                <span className="text-[10px] font-bold tracking-wider font-cb" style={{ color: teamText(teamColour) }}>
                  {d.Driver?.code}
                </span>
                <span className="text-[10px] text-ink-muted font-cb">
                  {d.points} pts
                </span>
              </div>
            )
          })}
        </div>
      </div>
      {!reduce && <button type="button" aria-label={paused ? 'Resume standings ticker' : 'Pause standings ticker'} onClick={() => setPaused(value => !value)} className="flex-none px-3 h-full text-ink-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-accent" title={paused ? 'Resume ticker' : 'Pause ticker'}>{paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}</button>}
    </div>
  )
}
