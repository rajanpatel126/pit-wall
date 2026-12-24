'use client'

import useSWR from 'swr'
import { motion, useReducedMotion } from 'framer-motion'
import { usePitWallStore } from '@/lib/store'
import { Reveal, RevealItem } from '@/components/motion/reveal'
import Countdown from './Countdown'
import CircuitCard from './CircuitCard'
import WeekendHub from './WeekendHub'

import { fetchJson } from '@/lib/api-client'
import { useSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { ScheduleResponse } from '@/types/jolpica'
import { raceDayPassed, sessionStart, formatRaceDate } from '@/lib/race-time'

export default function OverviewSection() {
  const { season } = useSeason()
  const { accentColour } = usePitWallStore()
  const reduce = useReducedMotion()
  const { data, error, isLoading } = useSWR(seasonUrl('/api/schedule', season), fetchJson<ScheduleResponse>, { refreshInterval: 600000 })

  const races = data?.races ?? []
  const now = new Date()

  const nextRace = races.find(r => !raceDayPassed(r, now))
  const nextRaceIndex = nextRace ? races.indexOf(nextRace) : -1

  const targetDate = nextRace ? sessionStart(nextRace.date, nextRace.time) : null

  return (
    <Reveal className="space-y-5">
      {/* Section label */}
      <RevealItem>
        <div className="flex items-center gap-3">
          <div className="w-1 h-5 rounded-full bg-accent" />
          <span className="text-sm tracking-widest uppercase text-white/50 font-cb">
            {nextRace ? `Round ${nextRace.round} · Up Next` : `${season} season`}
          </span>
        </div>
      </RevealItem>

      {nextRace ? (
        <RevealItem
          className="glass rounded-2xl p-8 md:p-10 border-t-2 border-t-accent"
          style={{ boxShadow: `0 0 50px ${accentColour}1f` }}
        >
          {/* One card · info+timer on the left, big track on the right */}
          <div className="flex flex-col lg:flex-row gap-10">

            {/* Left: identity + countdown */}
            <div className="flex-1 min-w-0 flex flex-col">
              <div className="text-sm tracking-widest uppercase mb-3 text-accent font-cb">
                {nextRace.Circuit?.Location?.country}
              </div>
              <h2 className="text-4xl md:text-6xl font-bold text-white leading-[0.95]">
                {nextRace.raceName?.replace(' Grand Prix', '')}{' '}
                <em className="not-italic font-script text-accent">Grand Prix</em>
              </h2>
              <p className="text-base text-white/55 font-cb mt-4">
                {nextRace.Circuit?.circuitName} · {nextRace.Circuit?.Location?.locality}
              </p>

              <div className="mt-auto pt-10">
                <div className="text-sm tracking-[0.25em] uppercase mb-5 text-white/40 font-cb">
                  Lights out in
                </div>
                {targetDate ? <Countdown targetDate={targetDate} /> : <p className="text-white/70">Start time to be confirmed</p>}
                <div className="text-sm text-white/45 font-cb mt-6 tnum">
                  {formatRaceDate(nextRace.localDate ?? nextRace.date)}
                </div>
              </div>
            </div>

            {/* Right: big track */}
            <div className="w-full lg:w-[34rem] flex-none">
              <CircuitCard race={nextRace} />
            </div>
          </div>
        </RevealItem>
      ) : (
        <RevealItem className="glass rounded-xl p-12 text-center text-white/30">
          {isLoading ? 'Loading schedule…' : error ? 'Schedule temporarily unavailable.' : races.length ? 'Season complete. Select another season to explore its calendar.' : 'Schedule has not been published yet.'}
        </RevealItem>
      )}

      {data && data.races.length > 0 && <WeekendHub schedule={data} />}

      {/* Upcoming — stacked on mobile, three across on large screens. Starts with the next race. */}
      {nextRace && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {races.slice(nextRaceIndex, nextRaceIndex + 3).map((r, idx: number) => {
            const isNext = idx === 0
            const target = sessionStart(r.date, r.time)
            const loc = [r.Circuit?.Location?.country, r.Circuit?.Location?.locality]
              .filter(Boolean)
              .join(' · ')
            return (
              <motion.div
                key={r.round}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25, margin: '0px 0px -8% 0px' }}
                transition={{ duration: 0.5, delay: idx * 0.12, ease: [0.22, 1, 0.36, 1] }}
                className={`glass rounded-2xl p-6 md:p-7 flex flex-col items-start justify-between gap-4 relative overflow-hidden sm:flex-row sm:items-center lg:flex-col lg:items-stretch lg:justify-between lg:gap-6 ${
                  isNext ? 'border-t-2 border-t-accent' : 'border-t-2 border-t-white/10'
                }`}
                style={
                  isNext
                    ? {
                        background: `linear-gradient(140deg, ${accentColour}33, ${accentColour}0d 55%, rgba(255,255,255,0.03))`,
                        boxShadow: `inset 0 0 0 1px ${accentColour}55, 0 0 48px ${accentColour}33`,
                      }
                    : undefined
                }
              >
                <div className="min-w-0">
                  {isNext ? (
                    <span className="inline-block text-xs font-bold tracking-widest uppercase font-cb px-2.5 py-1 rounded bg-accent text-white mb-2">
                      Next Race
                    </span>
                  ) : (
                    <div className="text-xs uppercase tracking-widest mb-2 text-white/35 font-cb">
                      Round {r.round}
                    </div>
                  )}
                  <div className="text-2xl md:text-3xl font-bold text-white leading-tight">
                    {r.raceName?.replace(' Grand Prix', '')}{' '}
                    <span className="font-script text-accent">GP</span>
                  </div>
                  <div className="text-sm mt-1 text-white/50 font-cb">{loc}</div>
                </div>

                <div className="flex-none">
                  {target ? <Countdown targetDate={target} compact /> : <span className="text-sm text-white/60">{formatRaceDate(r.localDate ?? r.date)} · Time TBC</span>}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </Reveal>
  )
}
