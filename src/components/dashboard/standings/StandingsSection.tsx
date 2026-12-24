'use client'

import { teamText } from '@/lib/theme'
import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { usePitWallStore } from '@/lib/store'
import { constructorColour, isProfileDriver } from '@/lib/teams'
import { Reveal, RevealItem } from '@/components/motion/reveal'

import { fetchJson } from '@/lib/api-client'
import { useStatisticsSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { StandingsResponse } from '@/types/jolpica'
import RaceWins from './RaceWins'

function PositionBadge({ pos }: { pos: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-sm font-bold tabular-nums w-6 text-right text-ink-muted">
        {pos}
      </span>
    </div>
  )
}

export default function StandingsSection() {
  const { season, upcoming } = useStatisticsSeason()
  const { driverCode } = usePitWallStore()
  const { data, isLoading, error } = useSWR(seasonUrl('/api/standings', season), fetchJson<StandingsResponse>, { refreshInterval: 600000 })

  const drivers = data?.drivers ?? []
  const constructors = data?.constructors ?? []
  const paired = drivers.length > 0 && (constructors.length > 0 || season < 1958)
  const driverListRef = useRef<HTMLDivElement>(null)
  const [driverListOverflows, setDriverListOverflows] = useState(false)

  useEffect(() => {
    const list = driverListRef.current
    if (!list) return
    list.scrollTop = 0
    const observer = new ResizeObserver(() => setDriverListOverflows(list.scrollHeight > list.clientHeight + 1))
    observer.observe(list)
    if (list.firstElementChild) observer.observe(list.firstElementChild)
    return () => observer.disconnect()
  }, [season, drivers.length, paired])

  const getTeamColour = (constructorId?: string) => constructorColour(constructorId)

  return (
    <Reveal className={`grid grid-cols-1 gap-6 ${paired ? 'lg:grid-cols-2' : ''}`}>
      {/* Drivers Championship */}
      <RevealItem className={`relative min-w-0 ${paired ? 'lg:min-h-[24rem]' : ''}`}>
        <div className={`glass rounded-2xl overflow-hidden border-t-2 border-t-accent flex flex-col ${paired ? 'lg:absolute lg:inset-x-0 lg:top-0 lg:max-h-full' : ''}`}>
          <div className="px-7 py-5 border-b border-white/[0.06] shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-1 h-5 rounded-full bg-accent" />
              <h2 className="text-base font-bold tracking-wider uppercase text-ink-secondary font-cb">
                {season} Drivers&apos; Championship{upcoming ? ' · Final' : ''}
              </h2>
            </div>
            {drivers.length > 0 && <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink-muted"><span>{drivers.length} {drivers.length === 1 ? 'driver' : 'drivers'}</span>{paired && driverListOverflows && <span className="hidden lg:inline">Scroll to see all drivers ↓</span>}<a href="#constructor-standings" className={`${paired ? 'lg:hidden' : ''} underline underline-offset-4 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent`}>View constructors ↓</a></div>}
          </div>

          {isLoading ? (
            <div className="divide-y divide-white/[0.04]">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="px-5 py-3 animate-pulse">
                  <div className="h-4 bg-white/5 rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : drivers.length === 0 ? (
            <p className="p-7 text-ink-muted">{error || data?.driversUnavailable ? 'Standings temporarily unavailable.' : 'No driver standings published for this season.'}</p>
          ) : (
            <div ref={driverListRef} role="region" aria-label="Driver standings list" tabIndex={0} className="min-h-0 lg:overflow-y-auto lg:[scrollbar-width:auto] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]">
              <Reveal className="divide-y divide-white/[0.04]" stagger={0.03} amount={0.05}>
                {drivers.map((d) => {
                  const myDriver = isProfileDriver(d.Driver, driverCode)
                  const colour = getTeamColour(d.Constructors?.at(-1)?.constructorId)

                  const linkCode = d.Driver?.profileCode ?? d.Driver?.code
                  return (
                    <RevealItem key={d.Driver?.driverId}>
                      <Link
                        href={`/driver/${linkCode}?season=${season}`}
                        className={`flex items-center gap-3.5 px-7 py-3.5 border-l-2 hover:bg-white/[0.03] transition-colors ${
                          myDriver ? 'bg-accent/[0.07] border-l-accent' : 'border-l-transparent'
                        }`}
                      >
                        <PositionBadge pos={d.positionText || d.position} />

                        <div className="w-1 h-7 rounded-full flex-none" style={{ background: colour }} />

                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-bold tracking-tight ${myDriver ? 'text-accent' : 'text-white'}`}>
                            {d.Driver?.givenName?.[0]}. {d.Driver?.familyName}
                            {myDriver && (
                              <span className="ml-1.5 text-[10px] uppercase tracking-wider text-accent">★</span>
                            )}
                          </div>
                          <div className="text-xs text-ink-muted">
                            {d.Constructors?.at(-1)?.name}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className={`text-lg font-bold tabular-nums font-kind ${myDriver ? 'text-accent' : 'text-ink-secondary'}`}>
                            {d.points}
                          </div>
                          <div className="text-xs text-ink-muted font-cb">pts</div>
                        </div>
                      </Link>
                    </RevealItem>
                  )
                })}
              </Reveal>
            </div>
          )}
        </div>
      </RevealItem>

      {/* Constructors Championship */}
      <RevealItem className="space-y-6 min-w-0">
        <div id="constructor-standings" className="glass rounded-2xl overflow-hidden border-t-2 border-t-accent">
          <div className="px-7 py-5 border-b border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="w-1 h-5 rounded-full bg-accent" />
              <h2 className="text-base font-bold tracking-wider uppercase text-ink-secondary font-cb">
                {season} Constructors&apos; Championship{upcoming ? ' · Final' : ''}
              </h2>
            </div>
          </div>

          {isLoading ? (
            <div className="divide-y divide-white/[0.04]">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="px-5 py-3 animate-pulse">
                  <div className="h-4 bg-white/5 rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : constructors.length === 0 ? (
            <p className="p-7 text-ink-muted">{error || data?.constructorsUnavailable ? 'Standings temporarily unavailable.' : season < 1958 ? 'The Constructors’ Championship began in 1958.' : 'No constructor standings published for this season.'}</p>
          ) : (
            <Reveal className="divide-y divide-white/[0.04]" stagger={0.04} amount={0.05}>
              {constructors.map((c) => {
                const colour = getTeamColour(c.Constructor?.constructorId)
                const maxPts = parseFloat(constructors[0]?.points ?? 1)
                const pct = maxPts > 0 ? Math.max(0, Math.min(100, (parseFloat(c.points) / maxPts) * 100)) : 0
                const gap = Number((maxPts - Number(c.points)).toFixed(3))

                return (
                  <RevealItem key={c.Constructor?.constructorId} className="px-7 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-bold w-5 tabular-nums text-ink-muted font-cb">
                          {c.positionText || c.position}
                        </span>
                        <div className="w-1 h-5 rounded-full" style={{ background: colour }} />
                        <span className="text-sm font-semibold text-white">
                          {c.Constructor?.name}
                        </span>
                      </div>
                      <span className="text-lg font-bold tabular-nums font-kind" style={{ color: teamText(colour) }}>
                        {c.points}
                      </span>
                    </div>

                    {/* Points bar */}
                    <div className="h-1.5 rounded-full overflow-hidden bg-white/[0.06]">
                      <motion.div
                        className="h-full rounded-full w-full origin-left"
                        style={{ background: colour }}
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: pct / 100 }}
                        viewport={{ once: true, amount: 0.5 }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                      />
                    </div>
                    <div className="mt-2 text-xs text-ink-muted text-right tabular-nums">
                      {c === constructors[0] ? 'Championship leader' : gap > 0 ? `${gap} ${gap === 1 ? 'point' : 'points'} behind leader` : gap === 0 ? 'Level with leader' : `${-gap} ${gap === -1 ? 'point' : 'points'} ahead of leader`}
                    </div>
                  </RevealItem>
                )
              })}
            </Reveal>
          )}
        </div>
        {!isLoading && <RaceWins season={season} constructors={constructors} drivers={drivers} />}
      </RevealItem>
    </Reveal>
  )
}
