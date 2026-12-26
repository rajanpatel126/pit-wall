'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useWeeklyCalls } from '@/lib/use-weekly-calls'
import { usePitWallStore } from '@/lib/store'
import { ArrowDownRight, ArrowUpRight, CalendarDays, Clock3, Flag, MapPin, Newspaper, Play, Trophy } from 'lucide-react'
import { memo, useEffect, useState } from 'react'
import useSWR from 'swr'
import { fetchJson } from '@/lib/api-client'
import { circuitPhoto } from '@/lib/circuit-photos'
import { CircuitPhotoCredit, CircuitPhotoImage } from '@/components/ui/CircuitPhoto'
import { formatRaceDate, nextWeekendSession, raceDayPassed, weekendSessions } from '@/lib/race-time'
import { seasonUrl } from '@/lib/season'
import { useWeekendSelection } from '@/lib/use-weekend-selection'
import type { ScheduleResponse } from '@/types/jolpica'
import type { NewsResponse } from './paddock/PaddockIntel'
import Countdown from './overview/Countdown'
import WeekendCall from './WeekendCall'

const sessionTime = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })

const shortcuts = [
  { title: 'Race replay', detail: 'Revisit the timing and race control', href: '#replay', icon: Play },
  { title: 'Predictions', detail: 'Pick the podium with friends', href: '#predictions', icon: Trophy },
  { title: 'Paddock intel', detail: 'Catch up between race weekends', href: '#paddock', icon: Newspaper },
]

const WeeklyChallenge = memo(function WeeklyChallenge() {
  const { weekly } = useWeeklyCalls()
  if (!weekly) return <div className="glass rounded-2xl p-4 text-sm text-ink-muted">Loading your weekly challenge…</div>
  return (
    <Link href={'/moments/' + weekly.item.slug + '?via=weekly'} className="group glass flex min-w-0 items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-surface-raised">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/12 text-brand"><Flag size={18} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-semibold text-brand">Weekly challenge · RD {weekly.item.round} {weekly.item.circuit} · {weekly.item.season}</p>
        <h3 className="text-sm font-bold">{weekly.item.question}</h3>
        {weekly.choice !== undefined && <p className="mt-1 text-xs text-ink-muted">On track · {weekly.item.choices[weekly.item.actual]}<br />Review and challenge a friend</p>}
      </div>
      <ArrowUpRight size={16} className="shrink-0 text-ink-muted group-hover:text-brand" aria-hidden="true" />
    </Link>
  )
})

export default function WeekendFrontpage({ season }: { season: number }) {
  const { data, isLoading, error } = useSWR(seasonUrl('/api/schedule', season), fetchJson<ScheduleResponse>, { refreshInterval: 600_000 })
  const { data: news } = useSWR('/api/intel', fetchJson<NewsResponse>, { refreshInterval: 600_000 })
  const setSelection = useWeekendSelection(state => state.setSelection)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const update = () => setNow(Date.now())
    const timer = window.setInterval(update, 1000)
    window.addEventListener('focus', update)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update) }
  }, [])

  const driverCode = usePitWallStore(state => state.driverCode)
  const races = data?.races ?? []
  const next = races.find(race => !raceDayPassed(race, new Date(now)))
  const race = next ?? races.at(-1)
  const photo = circuitPhoto(race?.Circuit.circuitId)
  const sessions = race ? weekendSessions(race) : []
  const nextSession = next ? nextWeekendSession(sessions, now) : undefined
  const start = nextSession?.start
  const weekInProgress = Boolean(next && sessions.some(session => session.start && Date.parse(session.start) <= now))
  const raceDates = race ? formatRaceDate(race.localDate ?? race.date) : null
  const title = race?.raceName ?? (isLoading ? 'Loading the calendar' : `${season} Formula 1`)
  const state = next ? weekInProgress ? 'Race weekend' : 'Up next' : race ? 'Season archive' : 'Race calendar'
  const sortedSessions = sessions.filter(session => !next || !session.start || Date.parse(session.start) > now)
  const scheduleRows = (sortedSessions.length ? sortedSessions : sessions).slice(0, 5)

  const openWeekend = () => {
    if (race) setSelection({ season, round: race.round })
  }

  return (
    <section className="space-y-4" aria-label="Weekend briefing">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        <article className="weekend-photo photo-ink relative flex min-h-[24rem] min-w-0 flex-col justify-end overflow-hidden rounded-3xl px-5 py-6 sm:min-h-[29rem] sm:px-8 sm:py-8 xl:px-10">
          {photo ? <CircuitPhotoImage photo={photo} eager /> : <Image src="/images/weekend-hero.webp" alt="" fill unoptimized fetchPriority="high" className="z-[-2] object-cover object-[72%_center] sm:object-center" />}
          <div className="absolute inset-x-5 top-5 flex flex-wrap items-center gap-2 sm:inset-x-8 sm:top-7 xl:inset-x-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#111215] px-3 py-1.5 text-xs font-bold tracking-wide text-white"><span className="size-1.5 rounded-full bg-brand" />{state}</span>
            {race && <span className="rounded-full bg-[#111215] px-3 py-1.5 font-mono text-xs tabular-nums text-white">Round {race.round} / {races.length}</span>}
          </div>
          <div className="max-w-xl">
            {raceDates && <p className="mb-2 font-mono text-xs font-semibold tracking-[0.12em] uppercase text-ink-secondary">{raceDates}</p>}
            <h2 className="max-w-[12ch] text-balance text-[clamp(2.1rem,5vw,4.6rem)] font-semibold leading-[0.99] tracking-[-0.06em] text-white">{title}</h2>
            {race ? <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-ink-secondary"><MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0" />{race.Circuit.circuitName} · {race.Circuit.Location.country}</p> : <p className="mt-3 max-w-sm text-sm text-ink-secondary">{error ? 'The schedule is temporarily unavailable.' : isLoading ? 'Fetching the published timetable.' : 'The schedule has not been published yet.'}</p>}
            <div className="mt-6 flex flex-wrap gap-2.5">
              {race && <a href="#weekend-hub" onClick={openWeekend} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-brand-ink hover:brightness-110">{next ? 'Open race weekend' : 'View race weekend'}<ArrowDownRight size={16} aria-hidden="true" /></a>}
              <a href="#calendar" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/45 bg-[#111215] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#292a2d]"><CalendarDays size={16} aria-hidden="true" />Full calendar</a>
            </div>
            {photo && <div className="mt-4"><CircuitPhotoCredit photo={photo} /></div>}
          </div>
        </article>

        <aside className="glass min-w-0 rounded-3xl px-5 py-5 sm:px-6 sm:py-6" aria-label="Weekend sessions">
          <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
            <h2 className="flex items-center gap-2.5 text-base font-bold"><Clock3 size={18} className="text-brand" aria-hidden="true" />{next ? 'Weekend sessions' : 'Race timetable'}</h2>
            <span className="text-xs text-ink-muted">Local time</span>
          </div>
          {start ? (
            <div className="my-3 rounded-xl border border-border bg-canvas px-4 py-3">
              <p className="mb-2 text-xs font-semibold text-brand">{nextSession.label} starts in</p>
              <Countdown targetDate={start} compact />
            </div>
          ) : null}
          {scheduleRows.length ? (
            <ol className="divide-y divide-border">
              {scheduleRows.map(session => (
                <li key={session.id} className="flex min-h-10 flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2 font-medium">{session.id === 'race' ? <Flag size={14} className="shrink-0 text-brand" aria-hidden="true" /> : <span className="size-1.5 shrink-0 rounded-full bg-border" aria-hidden="true" />}{session.label}</span>
                  <span className="shrink-0 text-xs text-ink-muted">{session.start ? sessionTime.format(new Date(session.start)) : session.date ? `${formatRaceDate(session.date)} · Time TBC` : 'Time TBC'}</span>
                </li>
              ))}
            </ol>
          ) : <p className="py-6 text-sm text-ink-muted">{isLoading ? 'Loading sessions…' : 'Session times are unavailable.'}</p>}
          {race && <a href="#weekend-hub" onClick={openWeekend} className="dashboard-link mt-3">Session details <ArrowUpRight size={16} aria-hidden="true" /></a>}
        </aside>
      </div>
      <WeekendCall races={races} driverCode={driverCode} now={now} />
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Race decisions</h2><Link href="/moments" className="dashboard-link">My calls</Link></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <WeeklyChallenge />
        {shortcuts.map(({ title, detail, href, icon: Icon }) => (
          <a key={href} href={href} className="group glass flex min-w-0 items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-surface-raised">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/12 text-brand"><Icon size={18} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1"><h3 className="text-sm font-bold">{title}</h3><p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">{href === '#paddock' ? news?.items[0]?.title ?? detail : detail}</p></div>
            <ArrowUpRight size={16} className="shrink-0 text-ink-muted group-hover:text-brand" aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  )
}
