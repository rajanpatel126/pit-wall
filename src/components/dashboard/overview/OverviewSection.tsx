'use client'

import useSWR from 'swr'
import { usePitWallStore } from '@/lib/store'
import { Reveal, RevealItem } from '@/components/motion/reveal'
import Countdown from './Countdown'
import CircuitCard from './CircuitCard'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function OverviewSection() {
  const { accentColour } = usePitWallStore()
  const { data } = useSWR('/api/schedule', fetcher, { refreshInterval: 600000 })

  const races = data?.races ?? []
  const now = new Date()

  const nextRace = races.find((r: any) => new Date(`${r.date}T${r.time ?? '00:00:00'}`) > now)
  const nextRaceIndex = races.indexOf(nextRace)

  const targetDate = nextRace ? `${nextRace.date}T${nextRace.time ?? '14:00:00'}` : null

  return (
    <Reveal className="space-y-5">
      {/* Section label */}
      <RevealItem>
        <div className="flex items-center gap-3">
          <div className="w-1 h-5 rounded-full bg-accent" />
          <span className="text-sm tracking-widest uppercase text-white/50 font-cb">
            Round {nextRaceIndex + 1} · Up Next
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
                {targetDate && <Countdown targetDate={targetDate} />}
                <div className="text-sm text-white/45 font-cb mt-6 tnum">
                  {new Date(targetDate!).toLocaleDateString('en-GB', {
                    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
                  })}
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
          Loading next race…
        </RevealItem>
      )}

      {/* Upcoming — swipeable row on mobile, three equal cards on desktop */}
      {races.length > 0 && (
        <RevealItem className="flex gap-4 overflow-x-auto snap-x snap-mandatory -mx-1 px-1 pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:mx-0 sm:px-0 sm:pb-0">
          {races.slice(nextRaceIndex + 1, nextRaceIndex + 4).map((r: any) => (
            <div
              key={r.round}
              className="flex-none w-[78%] snap-start sm:w-auto glass rounded-2xl p-6 md:p-7 border-t-2 border-t-white/10 flex flex-col justify-between min-h-[9rem]"
            >
              <div className="text-xs uppercase tracking-widest mb-3 text-white/35 font-cb">
                Round {r.round}
              </div>
              <div>
                <div className="text-xl md:text-2xl font-bold text-white leading-tight">
                  {r.raceName?.replace(' Grand Prix', '')}
                </div>
                <div className="text-sm mt-1 text-white/40 font-cb">
                  {r.Circuit?.Location?.country}
                </div>
              </div>
              <div className="text-sm mt-4 tnum text-accent font-cb">
                {new Date(r.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' })}
              </div>
            </div>
          ))}
        </RevealItem>
      )}
    </Reveal>
  )
}
