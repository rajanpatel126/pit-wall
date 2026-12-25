'use client'

import { motion } from 'framer-motion'
import useSWR from 'swr'
import { constructorColour } from '@/lib/teams'
import { teamText } from '@/lib/theme'
import { Reveal, RevealItem } from '@/components/motion/reveal'

import { fetchJson } from '@/lib/api-client'
import { useStatisticsSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { LastRaceResponse } from '@/types/openf1'
import RaceClassification from './RaceClassification'

const COMPOUND_COLOURS: Record<string, string> = {
  SOFT: '#E8002D',
  MEDIUM: '#FFC906',
  HARD: '#FFFFFF',
  INTERMEDIATE: '#39B54A',
  WET: '#0067FF',
}

export default function LastRaceSection() {
  const { season } = useStatisticsSeason()
  const { data, isLoading, error } = useSWR(seasonUrl('/api/last-race', season), fetchJson<LastRaceResponse>, { refreshInterval: 600000 })

  const race = data?.race
  const results = race?.Results ?? []
  const weather = data?.weather
  const stints = data?.stints ?? []

  const winners = results.filter(result => result.positionText === '1')
  const winner = winners[0]
  const p2 = results.find(result => result.positionText === '2')
  const p3 = results.find(result => result.positionText === '3')
  const fastestLap = results.find((r) => r.FastestLap?.rank === '1')

  const getTeamColour = (constructorId?: string) => constructorColour(constructorId)

  // Group stints by driver for top 3
  const top3Codes = [winner, p2, p3].flatMap(result => result?.Driver.code ? [result.Driver.code] : [])
  const top3Stints = top3Codes.map((code: string) => ({
    code,
    stints: stints.filter((s) => {
      const result = results.find((r) => r.Driver?.code === code)
      return s.driver_number === parseInt(result?.number ?? '0')
    }),
  }))

  const totalLaps = Number(winner?.laps) || 0

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-ink-muted">Loading last race…</div>
  }

  if (!race) {
    return <div className="flex items-center justify-center h-64 text-ink-muted">{error ? 'Race results temporarily unavailable.' : 'No race data yet this season.'}</div>
  }

  const winnerColour = getTeamColour(winner?.Constructor?.constructorId)
  const hasStrategy = totalLaps > 0 && top3Stints.some(driver => driver.stints.length > 0)
  const hasSummary = Boolean(winner || fastestLap || weather || hasStrategy)

  return (
    <Reveal className="space-y-4">
      {/* Section label */}
      <RevealItem>
        <div className="flex items-center gap-3">
          <div className="w-1 h-5 rounded-full bg-accent" />
          <span className="text-sm tracking-widest uppercase text-ink-muted">
            {season} Last Race · {race.raceName}
          </span>
        </div>
      </RevealItem>

      <div className={hasSummary && results.length ? 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:grid-cols-[minmax(0,1fr)_clamp(41rem,52%,44rem)]' : 'space-y-4'}>
        {hasSummary && (
          <div className="min-w-0 space-y-4">
            {/* Winner hero — top-rule uses the winner's team colour */}
            {winner && (
              <RevealItem
                className="glass rounded-2xl p-5 sm:p-6 border-t-2"
                style={{ borderTopColor: winnerColour, boxShadow: `0 0 50px ${winnerColour}1f` }}
              >
                <div className="text-xs uppercase tracking-widest mb-2 text-ink-muted">
                  {winners.length > 1 ? 'Shared Race Win' : 'Race Winner'}
                </div>
                <div className="grid gap-4">
                  <div className="flex-1">
                    <div className="text-3xl sm:text-4xl font-bold leading-tight wrap-anywhere" style={{ color: teamText(winnerColour) }}>
                      {winner.Driver?.givenName?.[0]}.{' '}
                      <em className="not-italic">{winner.Driver?.familyName}</em>
                    </div>
                    <div className="mt-2 text-sm tnum text-ink-muted">
                      {winner.Constructor?.name} · {winner.Time?.time ?? winner.status}
                    </div>
                    {winners.length > 1 && <p className="mt-2 text-sm text-ink-secondary">Shared with {winners.slice(1).map(result => `${result.Driver.givenName} ${result.Driver.familyName}`).join(', ')}</p>}
                  </div>

                  {/* P2 P3 */}
                  <div className="grid grid-cols-2 gap-3">
                    {[p2, p3].map((r, i: number) =>
                      r ? (
                        <div
                          key={r.Driver.driverId}
                          className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 bg-canvas border"
                          style={{ borderColor: `${getTeamColour(r.Constructor?.constructorId)}33` }}
                        >
                          <div className="text-xs font-bold text-ink-muted">
                            P{i + 2}
                          </div>
                          <div className="min-w-0 wrap-anywhere">
                            <div className="text-sm font-bold" style={{ color: teamText(getTeamColour(r.Constructor?.constructorId)) }}>
                              {r.Driver.givenName[0]}. {r.Driver.familyName}
                            </div>
                            <div className="text-xs text-ink-muted">{r.Constructor.name}</div>
                          </div>
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              </RevealItem>
            )}

            {(weather || fastestLap) && <Reveal className={weather && fastestLap ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2' : 'grid'} amount={0.1}>
              {/* Conditions */}
              {weather && (
                <RevealItem className="glass rounded-2xl p-5 border-t-2 border-t-accent">
                  <div className="text-xs uppercase tracking-widest mb-3 text-ink-muted">
                    Race Conditions
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Air Temp', value: `${weather.air_temperature?.toFixed(1)}°C` },
                      { label: 'Track Temp', value: `${weather.track_temperature?.toFixed(1)}°C` },
                      { label: 'Humidity', value: `${weather.humidity?.toFixed(0)}%` },
                      { label: 'Rain', value: weather.rainfall > 0 ? `${weather.rainfall} mm` : 'Dry' },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <div className="text-xs uppercase tracking-wider text-ink-muted">{label}</div>
                        <div className="text-xl font-bold mt-1 tnum">{value}</div>
                      </div>
                    ))}
                  </div>
                </RevealItem>
              )}

              {/* Fastest lap */}
              {fastestLap && (
                <RevealItem className="glass rounded-2xl p-5 border-t-2 border-t-accent">
                  <div className="text-xs uppercase tracking-widest mb-3 text-ink-muted">
                    Fastest Lap
                  </div>
                  <div className="text-3xl font-bold mb-2 tnum text-accent">
                    {fastestLap.FastestLap?.Time?.time}
                  </div>
                  <div className="text-sm font-semibold">
                    {fastestLap.Driver?.givenName} {fastestLap.Driver?.familyName}
                  </div>
                  <div className="text-sm mt-1.5 tnum text-ink-muted">
                    {fastestLap.FastestLap?.lap ? `Lap ${fastestLap.FastestLap.lap}` : 'Lap number unavailable'}{fastestLap.FastestLap?.AverageSpeed?.speed ? ` · ${fastestLap.FastestLap.AverageSpeed.speed} km/h avg` : ''}
                  </div>
                </RevealItem>
              )}
            </Reveal>}

            {/* Tyre strategy */}
            {hasStrategy && (
              <RevealItem className="glass rounded-2xl p-5 border-t-2 border-t-accent">
                <div className="text-xs uppercase tracking-widest mb-4 text-ink-muted">
                  Tyre Strategy · Top Finishers
                </div>
                <div className="space-y-3">
                  {top3Stints.map(({ code, stints: driverStints }) => {
                    const result = results.find((r) => r.Driver?.code === code)
                    if (!result) return null
                    return (
                      <div key={code} className="flex items-center gap-3">
                        <div className="w-16 flex-none">
                          <div className="text-xs font-bold text-ink-secondary">{code}</div>
                          <div className="text-[11px] text-ink-muted wrap-anywhere">{result.Driver?.familyName}</div>
                        </div>
                        <div className="flex-1 flex h-6 rounded overflow-hidden gap-0.5">
                          {driverStints.length > 0 ? (
                            driverStints.map((s) => {
                              const lapSpan = (s.lap_end - s.lap_start + 1) / totalLaps
                              return (
                                <motion.div
                                  key={s.stint_number}
                                  title={`${s.compound} \u00b7 Laps ${s.lap_start}\u2013${s.lap_end}`}
                                  className="h-full rounded-sm flex items-center justify-center origin-left"
                                  style={{
                                    width: `${lapSpan * 100}%`,
                                    background: COMPOUND_COLOURS[s.compound] ?? '#888',
                                  }}
                                  initial={{ scaleX: 0 }}
                                  whileInView={{ scaleX: 1 }}
                                  viewport={{ once: true, amount: 0.6 }}
                                  transition={{ duration: 0.5, ease: 'easeOut' }}
                                >
                                  <span className={`text-[11px] font-bold ${s.compound === 'SOFT' || s.compound === 'WET' ? 'text-[#fff]' : 'text-black'}`}>{s.compound[0]}</span>
                                </motion.div>
                              )
                            })
                          ) : (
                            <div className="flex-1 h-full rounded-sm bg-white/[0.06]" />
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Legend */}
                <div className="flex gap-x-4 gap-y-2 mt-4 flex-wrap">
                  {Object.entries(COMPOUND_COLOURS).map(([compound, colour]) => (
                    <div key={compound} className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-sm ring-1 ring-border" style={{ background: colour }} />
                      <span className="text-[11px] uppercase tracking-wider text-ink-muted">{compound}</span>
                    </div>
                  ))}
                </div>
              </RevealItem>
            )}

          </div>
        )}
        {/* Full classification — every driver */}
        {results.length > 0 && (
          <RevealItem className={`mx-auto w-full max-w-[44rem] min-w-0 ${hasSummary ? 'lg:relative lg:min-h-96' : ''}`}>
            <div className={`glass flex flex-col overflow-hidden rounded-2xl border-t-2 border-t-accent ${hasSummary ? 'lg:absolute lg:inset-0' : ''}`}>
              <div className="shrink-0 px-4 py-3 border-b border-border">
                <div className="text-sm uppercase tracking-widest text-ink-muted">
                  Full Classification · {results.length} {results.length === 1 ? 'entry' : 'entries'}
                </div>
              </div>
              <RaceClassification race={race} fitSummary={hasSummary} />
            </div>
          </RevealItem>
        )}
      </div>
    </Reveal>
  )
}
