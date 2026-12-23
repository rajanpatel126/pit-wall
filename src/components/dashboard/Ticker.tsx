'use client'

import useSWR from 'swr'

import { constructorColour } from '@/lib/teams'

import { fetchJson } from '@/lib/api-client'
import { useStatisticsSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { StandingsResponse } from '@/types/jolpica'

export default function Ticker() {
  const { season, upcoming } = useStatisticsSeason()
  const { data } = useSWR(seasonUrl('/api/standings', season), fetchJson<StandingsResponse>, { refreshInterval: 600000 })

  const drivers = data?.drivers ?? []

  if (drivers.length === 0) {
    return (
      <div className="h-8 flex items-center px-4 bg-[#141414] border-b border-white/[0.06]">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-white/20 font-cb">
          <span className="w-1 h-1 rounded-full bg-accent" />
          Standings · F1 {season}
        </div>
      </div>
    )
  }

  const items = [...drivers, ...drivers] // duplicate for seamless loop

  return (
    <div className="h-8 overflow-hidden relative flex items-center bg-[#141414] border-b border-white/[0.06]">
      {/* Live badge */}
      <div className="flex-none flex items-center gap-1.5 px-3 z-10 border-r border-white/[0.08] bg-[#141414]">
        <div className="w-1.5 h-1.5 rounded-full bg-accent" />
        <span className="text-[10px] font-bold tracking-widest uppercase text-accent font-cb">
          {season} {upcoming ? 'Final standings' : 'Standings'}
        </span>
      </div>

      {/* Scrolling items */}
      <div className="flex-1 overflow-hidden">
        <div className="ticker-track flex items-center gap-0">
          {items.map((d, i: number) => {
            const teamColour = constructorColour(d.Constructors?.[0]?.constructorId)

            return (
              <div
                key={`${d.Driver?.code}-${i}`}
                className="flex items-center gap-2 px-4 border-r border-white/[0.06]"
              >
                <span className="text-[10px] font-bold w-4 text-right text-white/35 font-cb">
                  P{d.position}
                </span>
                <span className="text-[10px] font-bold tracking-wider font-cb" style={{ color: teamColour }}>
                  {d.Driver?.code}
                </span>
                <span className="text-[10px] text-white/50 font-cb">
                  {d.points} pts
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
