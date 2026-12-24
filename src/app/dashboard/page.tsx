'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { ArrowUp } from 'lucide-react'
import { usePitWallStore } from '@/lib/store'
import { DRIVERS, TEAMS } from '@/lib/teams'
import { useSeason } from '@/lib/use-season'
import { FIRST_SEASON } from '@/lib/season'
import { useHydrated } from '@/lib/use-hydrated'
import Ticker from '@/components/dashboard/Ticker'
import StatStrip from '@/components/dashboard/StatStrip'
import HeroName from '@/components/dashboard/HeroName'
import DataAvailability from '@/components/dashboard/DataAvailability'
import { hasHistorySeason, historySource } from '@/lib/history-source'
import { inviteFromFragment, leagueInvitePath } from '@/lib/league-invite'

// Below-the-fold sections are code-split so the hero paints on a small bundle.
const SectionFallback = () => (
  <div className="glass rounded-2xl h-72 animate-pulse" />
)
const dyn = (loader: Parameters<typeof dynamic>[0]) =>
  dynamic(loader, { loading: SectionFallback })

const DriverSpotlight = dyn(() => import('@/components/dashboard/driver/DriverSpotlight'))
const TeammateBattle = dyn(() => import('@/components/dashboard/driver/TeammateBattle'))
const OverviewSection = dyn(() => import('@/components/dashboard/overview/OverviewSection'))
const StandingsSection = dyn(() => import('@/components/dashboard/standings/StandingsSection'))
const ChampionshipProgression = dyn(() => import('@/components/dashboard/standings/ChampionshipProgression'))
const LastRaceSection = dyn(() => import('@/components/dashboard/last-race/LastRaceSection'))
const RaceReplay = dyn(() => import('@/components/dashboard/replay/RaceReplay'))
const LiveRaceCentre = dyn(() => import('@/components/dashboard/live/LiveRaceCentre'))
const PredictionLeagues = dyn(() => import('@/components/dashboard/predictions/PredictionLeagues'))
const CalendarSection = dyn(() => import('@/components/dashboard/calendar/CalendarSection'))
const PaddockIntel = dyn(() => import('@/components/dashboard/paddock/PaddockIntel'))

const NAV_LINKS = [
  { label: 'Race Weekend', href: '#overview' },
  { label: 'Live Timing', href: '#live' },
  { label: 'Your Driver', href: '#driver' },
  { label: 'Standings', href: '#standings' },
  { label: 'Last Race', href: '#last-race' },
  { label: 'Replay', href: '#replay' },
  { label: 'Calendar', href: '#calendar' },
  { label: 'Predictions', href: '#predictions' },
  { label: 'Paddock Intel', href: '#paddock' },
]

export default function DashboardPage() {
  const router = useRouter()
  const { season, current, automatic, selected, select, statisticsSeason, upcoming } = useSeason()
  const { onboardingComplete, accentColour, userName, driverCode, teamId, reset } = usePitWallStore()
  const mounted = useHydrated()
  const controlsRef = useRef<HTMLElement>(null)
  const [showBackToTop, setShowBackToTop] = useState(false)

  const driver = DRIVERS.find(d => d.code === driverCode)
  const team = TEAMS[teamId]

  const driverPill =
    driver && team ? (
      <div className="flex items-center gap-2 px-2.5 py-1 sm:px-3.5 sm:py-2 rounded-full bg-accent/[0.09] border border-accent/[0.21] whitespace-nowrap">
        <span className="text-base text-white">{driver.flag}</span>
        <span className="text-accent font-cb text-sm font-bold">{driver.code}</span>
        <span className="text-white/55 font-cb text-sm">{team.shortName}</span>
      </div>
    ) : null

  const editButton = (
    <button
      onClick={reset}
      className="flex-none min-h-9 text-white/65 hover:text-white transition-colors font-cb text-xs tracking-wider uppercase bg-transparent border-none cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-accent"
    >
      / edit profile
    </button>
  )


  useEffect(() => {
    const timer = setTimeout(() => {
      if (mounted && !onboardingComplete) {
        const invite = inviteFromFragment(window.location.hash)
        router.replace(invite ? leagueInvitePath(invite) : '/')
      }
    }, 200)
    return () => clearTimeout(timer)
  }, [mounted, onboardingComplete, router])

  useEffect(() => {
    if (!accentColour) return
    document.documentElement.style.setProperty('--accent', accentColour)
    const hex = accentColour.replace('#', '')
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    document.documentElement.style.setProperty('--accent-subtle', `rgba(${r},${g},${b},0.12)`)
    document.documentElement.style.setProperty('--accent-glow', `rgba(${r},${g},${b},0.25)`)
  }, [accentColour])

  useEffect(() => {
    const controls = controlsRef.current
    if (!mounted || !onboardingComplete || !controls) return
    const root = document.documentElement
    const updateHeight = () => root.style.setProperty('--dashboard-header-height', `${controls.offsetHeight}px`)
    const updateScroll = () => setShowBackToTop(window.scrollY > 300)
    const observer = new ResizeObserver(updateHeight)
    observer.observe(controls)
    updateHeight()
    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', updateScroll)
      root.style.removeProperty('--dashboard-header-height')
    }
  }, [mounted, onboardingComplete])

  const backToTop = () => {
    controlsRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  if (!mounted || !onboardingComplete) return null

  return (
    <div className="dashboard-shell bg-base min-h-screen">

      <header ref={controlsRef} tabIndex={-1} aria-label="Dashboard controls" className="sticky top-0 z-50 bg-base border-b border-white/10 shadow-lg shadow-black/20">
        <Ticker />
        <div className="px-[clamp(0.75rem,5vw,5rem)]">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
              <label htmlFor="season-select" className="text-white/65 font-cb text-xs tracking-wider uppercase whitespace-nowrap">Season</label>
              <select id="season-select" value={selected ?? 'auto'} onChange={event => select(event.target.value === 'auto' ? null : Number(event.target.value))} className="bg-surface border border-white/20 rounded-lg px-2 py-1.5 text-sm text-white max-w-full min-w-0 min-h-9">
                <option value="auto">Automatic ({automatic})</option>
                {Array.from({ length: current + 2 - FIRST_SEASON }, (_, i) => current + 1 - i).map(year => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
            <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
              {driverPill}
              {editButton}
            </div>
          </div>

          {/* All dashboard destinations remain reachable on narrow screens. */}
          <nav aria-label="Dashboard sections" className="flex gap-5 overflow-x-auto whitespace-nowrap -mx-1 px-1 min-w-0">
              {NAV_LINKS.map(link => (
                <a
                  key={link.href}
                  href={link.href}
                  className="flex-none flex items-center min-h-10 text-white/65 hover:text-accent transition-colors font-cb text-sm tracking-[0.13em] uppercase no-underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]"
                >
                  {link.label}
                </a>
              ))}
          </nav>
        </div>
      </header>

      <div className="relative overflow-hidden border-b border-white/[0.06] py-[clamp(1.75rem,5vh,3rem)] px-[clamp(1.25rem,5vw,5rem)]">
        <div aria-hidden className="absolute -top-[30%] left-1/2 -translate-x-1/2 w-4/5 h-[120%] pointer-events-none blur-[20px] z-0" style={{ background: `radial-gradient(ellipse at center, ${accentColour}22 0%, transparent 60%)` }} />

        {/* Big name — typewriter, plays once ever */}
        <div className="relative z-[1]">
          <HeroName userName={userName} accentColour={accentColour} />
        </div>
      </div>
      {upcoming && <p className="text-sm text-white/65 px-[clamp(1.25rem,5vw,5rem)] py-3 border-b border-white/10" role="status">{season} preseason · Completed statistics from {statisticsSeason}</p>}
      {hasHistorySeason(statisticsSeason) && <p className="px-[clamp(1.25rem,5vw,5rem)] py-2 text-xs text-white/60">Completed season data from <a href={historySource.releaseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">F1DB {historySource.release}</a> · <a href={historySource.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">CC BY 4.0</a>.</p>}

      {/* Stat strip */}
      <StatStrip />

      {/* Scrollable sections */}
      <main className="max-w-[90rem] mx-auto flex flex-col py-[clamp(2rem,5vw,4rem)] px-[clamp(1.25rem,5vw,5rem)] gap-[clamp(3rem,8vw,6rem)]">
        <DataAvailability />
        <section id="overview"><OverviewSection /></section>
        <section id="live"><LiveRaceCentre /></section>
        <section id="driver" className="space-y-6"><DriverSpotlight /><TeammateBattle /></section>
        <section id="standings" className="space-y-6"><StandingsSection /><ChampionshipProgression /></section>
        <section id="last-race"><LastRaceSection /></section>
        <section id="replay"><RaceReplay /></section>
        <section id="calendar"><CalendarSection /></section>
        <section id="predictions"><PredictionLeagues /></section>
        <section id="paddock"><PaddockIntel /></section>
      </main>

      {/* Footer */}
      <footer className="py-6 px-[clamp(1.25rem,5vw,5rem)] border-t border-white/[0.06] mt-8">
        <div className="max-w-[90rem] mx-auto text-center text-white/20 font-cb text-[0.7rem]">
          <span className="font-kind text-2xl text-white/35">The Pit Wall</span>
          {' '}· F1 {season}
        </div>
      </footer>
      {showBackToTop && <button type="button" onClick={backToTop} aria-label="Back to top" title="Back to top" className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6 z-40 grid place-items-center size-12 rounded-full bg-surface-raised text-white border border-white/25 shadow-lg shadow-black/40 hover:text-accent hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"><ArrowUp size={22} aria-hidden="true" /></button>}
    </div>
  )
}
