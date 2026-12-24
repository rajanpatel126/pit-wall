'use client'

import { motion } from 'framer-motion'
import useSWR from 'swr'
import { constructorColour } from '@/lib/teams'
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

  const totalLaps = parseInt(results[0]?.laps ?? '1')

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-ink-muted">Loading last race…</div>
  }

  if (!race) {
    return <div className="flex items-center justify-center h-64 text-ink-muted">{error ? 'Race results temporarily unavailable.' : 'No race data yet this season.'}</div>
  }

  const winnerColour = getTeamColour(winner?.Constructor?.constructorId)

  return (
    <Reveal className="space-y-6">
      {/* Section label */}
      <RevealItem>
        <div className="flex items-center gap-3">
          <div className="w-1 h-5 rounded-full bg-accent" />
          <span className="text-sm tracking-widest uppercase text-ink-muted font-cb">
            {season} Last Race · {race.raceName}
          </span>
        </div>
      </RevealItem>

      {/* Winner hero — top-rule uses the winner's team colour */}
      {winner && (
        <RevealItem
          className="glass rounded-2xl p-8 md:p-10 border-t-2"
          style={{ borderTopColor: winnerColour, boxShadow: `0 0 50px ${winnerColour}1f` }}
        >
          <div className="text-xs uppercase tracking-widest mb-2 text-ink-muted font-cb">
            {winners.length > 1 ? 'Shared Race Win' : 'Race Winner'}
          </div>
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <div className="flex-1">
              <div className="text-5xl md:text-6xl font-bold leading-none font-kind" style={{ color: winnerColour }}>
                {winner.Driver?.givenName?.[0]}.{' '}
                <em className="not-italic font-script">{winner.Driver?.familyName}</em>
              </div>
              <div className="mt-2 text-sm tnum text-ink-muted font-cb">
                {winner.Constructor?.name} · {winner.Time?.time ?? winner.status}
              </div>
              {winners.length > 1 && <p className="mt-2 text-sm text-ink-secondary">Shared with {winners.slice(1).map(result => `${result.Driver.givenName} ${result.Driver.familyName}`).join(', ')}</p>}
            </div>

            {/* P2 P3 */}
            <div className="flex gap-3">
              {[p2, p3].map((r, i: number) =>
                r ? (
                  <div
                    key={r.Driver?.code}
                    className="rounded-lg px-4 py-3 text-center bg-white/[0.04] border"
                    style={{ borderColor: `${getTeamColour(r.Constructor?.constructorId)}33` }}
                  >
                    <div className="text-xs uppercase tracking-wider mb-1 text-ink-muted font-cb">
                      P{i + 2}
                    </div>
                    <div className="text-sm font-bold" style={{ color: getTeamColour(r.Constructor?.constructorId) }}>
                      {r.Driver?.code}
                    </div>
                    <div className="text-[10px] text-ink-muted font-cb">{r.Constructor?.name}</div>
                  </div>
                ) : null
              )}
            </div>
          </div>
        </RevealItem>
      )}

      <Reveal className="grid grid-cols-1 md:grid-cols-2 gap-6" amount={0.1}>
        {/* Conditions */}
        {weather && (
          <RevealItem className="glass rounded-2xl p-7 md:p-8 border-t-2 border-t-accent">
            <div className="text-sm uppercase tracking-widest mb-5 text-ink-muted font-cb">
              Race Conditions
            </div>
            <div className="grid grid-cols-2 gap-5">
              {[
                { label: 'Air Temp', value: `${weather.air_temperature?.toFixed(1)}°C` },
                { label: 'Track Temp', value: `${weather.track_temperature?.toFixed(1)}°C` },
                { label: 'Humidity', value: `${weather.humidity?.toFixed(0)}%` },
                { label: 'Rain', value: weather.rainfall > 0 ? `${weather.rainfall} mm` : 'Dry' },
              ].map(({ label, value }) => (
                <div key={label}>
                  <div className="text-xs uppercase tracking-wider text-ink-muted font-cb">{label}</div>
                  <div className="text-3xl font-bold mt-1 tnum font-kind text-white">{value}</div>
                </div>
              ))}
            </div>
          </RevealItem>
        )}

        {/* Fastest lap */}
        {fastestLap && (
          <RevealItem className="glass rounded-2xl p-7 md:p-8 border-t-2 border-t-accent">
            <div className="text-sm uppercase tracking-widest mb-5 text-ink-muted font-cb">
              Fastest Lap
            </div>
            <div className="text-5xl font-bold mb-3 tnum font-kind text-accent">
              {fastestLap.FastestLap?.Time?.time}
            </div>
            <div className="text-base text-ink-muted font-cb">
              {fastestLap.Driver?.givenName} {fastestLap.Driver?.familyName}
            </div>
            <div className="text-sm mt-1.5 tnum text-ink-muted font-cb">
              {fastestLap.FastestLap?.lap ? `Lap ${fastestLap.FastestLap.lap}` : 'Lap number unavailable'}{fastestLap.FastestLap?.AverageSpeed?.speed ? ` · ${fastestLap.FastestLap.AverageSpeed.speed} km/h avg` : ''}
            </div>
          </RevealItem>
        )}
      </Reveal>

      {/* Tyre strategy */}
      {top3Stints.some(d => d.stints.length > 0) && (
        <RevealItem className="glass rounded-2xl p-7 md:p-8 border-t-2 border-t-accent">
          <div className="text-sm uppercase tracking-widest mb-6 text-ink-muted font-cb">
            Tyre Strategy · Top Finishers
          </div>
          <div className="space-y-3">
            {top3Stints.map(({ code, stints: driverStints }) => {
              const result = results.find((r) => r.Driver?.code === code)
              if (!result) return null
              return (
                <div key={code} className="flex items-center gap-3">
                  <div className="w-12 flex-none">
                    <div className="text-[10px] font-bold text-ink-muted font-cb">{code}</div>
                    <div className="text-[9px] text-ink-muted font-cb">{result.Driver?.familyName}</div>
                  </div>
                  <div className="flex-1 flex h-6 rounded overflow-hidden gap-0.5">
                    {driverStints.length > 0 ? (
                      driverStints.map((s) => {
                        const lapSpan = (s.lap_end - s.lap_start + 1) / totalLaps
                        return (
                          <motion.div
                            key={s.stint_number}
                            className="h-full rounded-sm flex items-center justify-center origin-left"
                            style={{
                              width: `${lapSpan * 100}%`,
                              background: COMPOUND_COLOURS[s.compound] ?? '#888',
                              opacity: 0.85,
                            }}
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true, amount: 0.6 }}
                            transition={{ duration: 0.5, ease: 'easeOut' }}
                          >
                            <span className="text-[8px] font-black text-black">{s.compound[0]}</span>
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
          <div className="flex gap-4 mt-4 flex-wrap">
            {Object.entries(COMPOUND_COLOURS).map(([compound, colour]) => (
              <div key={compound} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm" style={{ background: colour }} />
                <span className="text-[10px] uppercase tracking-wider text-ink-muted font-cb">{compound}</span>
              </div>
            ))}
          </div>
        </RevealItem>
      )}

      {/* Full classification — every driver */}
      {results.length > 0 && (
        <RevealItem className="glass rounded-2xl border-t-2 border-t-accent overflow-hidden">
          <div className="px-7 py-5 border-b border-white/[0.06]">
            <div className="text-sm uppercase tracking-widest text-ink-muted font-cb">
              Full Classification · {results.length} {results.length === 1 ? 'entry' : 'entries'}
            </div>
          </div>
          <RaceClassification race={race} />
        </RevealItem>
      )}
    </Reveal>
  )
}
