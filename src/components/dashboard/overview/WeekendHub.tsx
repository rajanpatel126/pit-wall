'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { CalendarDays, Clock3, Flag, Trophy } from 'lucide-react'
import { fetchJson } from '@/lib/api-client'
import { circuitPhoto } from '@/lib/circuit-photos'
import { CircuitPhotoCredit, CircuitPhotoImage } from '@/components/ui/CircuitPhoto'
import { seasonUrl } from '@/lib/season'
import { formatRaceDate, nextWeekendSession, raceDayPassed, sessionStatus, weekendSessions } from '@/lib/race-time'
import { constructorColour } from '@/lib/teams'
import { useWeekendSelection } from '@/lib/use-weekend-selection'
import RaceClassification from '@/components/dashboard/last-race/RaceClassification'
import type { JolpicaRaceResult, ScheduleResponse } from '@/types/jolpica'
import Countdown from './Countdown'
import CircuitCard from './CircuitCard'
import WeekendSessionResults from './WeekendSessionResults'

interface RaceResultResponse {
  season: number
  round: string
  race: JolpicaRaceResult | null
}

interface Props {
  schedule: ScheduleResponse
}

export default function WeekendHub({ schedule }: Props) {
  const { selection, setSelection } = useWeekendSelection()
  const [utc, setUtc] = useState(false)
  const [showCircuit, setShowCircuit] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const update = () => setNow(Date.now())
    const timer = setInterval(update, 1000)
    window.addEventListener('focus', update)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', update)
    }
  }, [])

  const { season, races, source } = schedule
  const nextRace = races.find(race => !raceDayPassed(race, new Date(now)))
  const selectedRound = selection?.season === season ? selection.round : undefined
  const race = races.find(r => r.round === selectedRound) ?? nextRace ?? races.at(-1)
  const sessions = race ? weekendSessions(race) : []
  const nextSession = nextWeekendSession(sessions, now)
  const raceSession = sessions.find(session => session.id === 'race')
  const resultsEligible = race && (raceDayPassed(race, new Date(now)) || (raceSession?.start && Date.parse(raceSession.start) <= now))
  const { data: result, error: resultsError, isLoading: resultsLoading } = useSWR(
    resultsEligible ? seasonUrl(`/api/race-results?round=${encodeURIComponent(race.round)}`, season) : null,
    fetchJson<RaceResultResponse>,
    { refreshInterval: 600_000 },
  )

  if (!race) return null

  const featuredRace = nextRace ?? races.at(-1)
  const selectedPhoto = race.round !== featuredRace?.round ? circuitPhoto(race.Circuit.circuitId) : undefined

  const timezone = utc ? 'UTC' : Intl.DateTimeFormat().resolvedOptions().timeZone
  const formatTime = (start: string) => new Intl.DateTimeFormat(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short', timeZone: timezone,
  }).format(new Date(start))
  const sprint = sessions.some(session => session.id === 'sprint')
  const firstDay = race.weekendStart ?? sessions.map(session => session.date).filter((date): date is string => Boolean(date)).sort()[0]
  const raceDate = race.localDate ?? race.date
  const sessionHasStarted = (id: string) => sessions.some(session => session.id === id && session.start && Date.parse(session.start) <= now)
  const qualifyingEligible = Boolean(resultsEligible || sessionHasStarted('qualifying'))
  const sprintEligible = sprint && Boolean(resultsEligible || sessionHasStarted('sprint'))
  const podium = result?.race?.Results.filter(position => ['1', '2', '3'].includes(position.positionText)).sort((a, b) => Number(a.position) - Number(b.position)) ?? []

  return (
    <section id="weekend-hub" aria-labelledby="weekend-heading" className="glass rounded-2xl overflow-hidden border-t-2 border-t-accent scroll-mt-12">
      <header className="flex flex-wrap items-center justify-between gap-4 px-5 md:px-6 py-4 border-b border-border">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-ink-muted">Round {race.round} / {races.length} · {season}</p>
          <h2 id="weekend-heading" className="mt-1 text-2xl md:text-3xl font-bold text-white">Race weekend</h2>
          <p className="mt-1 text-ink-muted">{race.raceName} · {race.Circuit.circuitName}</p>
        </div>
        <div className="flex flex-col gap-1 w-full sm:w-auto sm:max-w-xs">
          <label htmlFor="weekend-round" className="text-xs text-ink-muted">Choose a Grand Prix</label>
          <select id="weekend-round" value={race.round} onChange={event => setSelection({ season, round: event.target.value })} className="min-w-0 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-white focus-visible:outline-2 focus-visible:outline-accent">
            {races.map(item => <option key={item.round} value={item.round}>Round {item.round} — {item.raceName}</option>)}
          </select>
          {selectedRound && nextRace && race.round !== nextRace.round && <button type="button" onClick={() => setSelection(null)} className="self-start text-sm text-accent underline underline-offset-4">Back to next race</button>}
        </div>
      </header>

      {selectedPhoto && (
        <figure className="grid border-b border-border bg-surface lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="relative isolate aspect-video overflow-hidden bg-canvas lg:aspect-auto lg:min-h-44">
            <CircuitPhotoImage photo={selectedPhoto} />
          </div>
          <figcaption className="flex flex-col justify-center gap-2 p-5 sm:p-8">
            <p className="text-lg font-semibold text-white sm:text-xl">{selectedPhoto.alt}</p>
            <CircuitPhotoCredit photo={selectedPhoto} />
          </figcaption>
        </figure>
      )}

      <div className="grid gap-px bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div className="bg-canvas p-5 md:p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5"><CalendarDays size={14} aria-hidden="true" />{firstDay && firstDay !== raceDate ? `${formatRaceDate(firstDay)} – ` : ''}{formatRaceDate(raceDate)}</span>
            {sprint && <span className="rounded-full border border-accent/50 px-3 py-1.5 text-accent">Sprint weekend</span>}
          </div>

          {nextSession?.start ? (
            <div>
              <div className="flex items-center gap-2 text-sm text-ink-muted"><Clock3 size={16} aria-hidden="true" />Next scheduled session</div>
              <h3 className="mt-2 text-2xl font-bold text-white">{nextSession.label}</h3>
              <p className="mt-1 mb-3 text-sm text-ink-muted">{formatTime(nextSession.start)}</p>
              <Countdown targetDate={nextSession.start} compact />
            </div>
          ) : (
            <div>
              <Flag size={24} className="text-accent mb-3" aria-hidden="true" />
              <h3 className="text-xl font-bold text-white">{resultsEligible ? 'Race results' : 'Session times pending'}</h3>
              <p className="text-sm text-ink-muted mt-2">{resultsEligible ? 'Official results appear when the data provider publishes them.' : 'Check back when the session start times are available.'}</p>
            </div>
          )}

          {resultsEligible && (
            <div className="space-y-2" aria-label="Race podium">
              <h3 className="flex items-center gap-2 text-xs uppercase tracking-widest text-ink-muted"><Trophy size={15} aria-hidden="true" />Race podium</h3>
              {podium.length ? podium.map(item => (
                <div key={`${item.Driver.driverId}:${item.position}:${item.number}`} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
                  <span className="font-bold text-accent">P{item.position}</span>
                  <span className="w-1 h-8 rounded-full" style={{ background: constructorColour(item.Constructor?.constructorId) }} />
                  <div className="min-w-0"><p className="font-semibold text-white">{item.Driver.givenName} {item.Driver.familyName}</p><p className="text-xs text-ink-muted">{item.Constructor.name}</p></div>
                </div>
              )) : <p className="text-sm text-ink-muted" role="status">{resultsLoading ? 'Loading results…' : resultsError ? 'Results temporarily unavailable.' : 'No results published yet.'}</p>}
            </div>
          )}
          <button type="button" aria-expanded={showCircuit} aria-controls="weekend-circuit" onClick={() => setShowCircuit(value => !value)} className="dashboard-link min-h-8">{showCircuit ? 'Hide circuit guide' : 'Explore this circuit'}</button>
          {!showCircuit && !resultsEligible && <CircuitCard race={race} compact />}
        </div>

        <div className="bg-canvas p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <h3 className="font-bold text-white">Session schedule</h3>
            <div className="flex rounded-lg border border-border p-1" aria-label="Time display">
              <button type="button" aria-pressed={!utc} onClick={() => setUtc(false)} className={`px-3 py-1.5 text-xs rounded-md ${!utc ? 'bg-surface-raised text-white' : 'text-ink-muted'}`}>Local time</button>
              <button type="button" aria-pressed={utc} onClick={() => setUtc(true)} className={`px-3 py-1.5 text-xs rounded-md ${utc ? 'bg-surface-raised text-white' : 'text-ink-muted'}`}>UTC</button>
            </div>
          </div>
          <ol className="divide-y divide-border">
            {sessions.map(session => (
              <li key={session.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${nextSession?.id === session.id ? 'border-l-2 border-accent pl-3' : ''}`}>
                <div className="min-w-0"><p className="font-semibold text-white">{session.label}</p><p className="text-sm text-ink-muted mt-0.5">{session.start ? formatTime(session.start) : session.date ? `${formatRaceDate(session.date)} · Time TBC` : 'Start time to be confirmed'}</p></div>
                <span className={`text-xs ${nextSession?.id === session.id ? 'text-accent font-bold' : 'text-ink-muted'}`}>{nextSession?.id === session.id ? 'Next session' : sessionStatus(session, now)}</span>
              </li>
            ))}
          </ol>
          <p className="text-xs text-ink-muted mt-4">{source === 'f1db-archive' ? 'Historical F1DB timetable' : source === 'published-calendar' ? 'Published FIA session timetable · Start times may change' : source === 'jolpica-with-published-times' ? 'Jolpica schedule with matching FIA timetable information · Start times may change' : 'Jolpica schedule · Start times may change'}.</p>
        </div>
      </div>
      <div id="weekend-circuit" hidden={!showCircuit} className="border-t border-border bg-canvas p-5 md:p-6">
        {showCircuit && <CircuitCard race={race} />}
      </div>
      {result?.race && result.race.Results.length > 0 && <details key={`${season}-${race.round}`} className="border-t border-border px-5 py-4 md:px-6"><summary className="font-semibold text-white cursor-pointer">Full race classification ({result.race.Results.length} {result.race.Results.length === 1 ? 'entry' : 'entries'})</summary><div className="mx-auto mt-4 max-w-[44rem] rounded-xl border border-border overflow-hidden"><RaceClassification race={result.race} /></div></details>}
      {qualifyingEligible && <WeekendSessionResults key={`${season}-${race.round}-qualifying`} race={race} session="qualifying" />}
      {sprintEligible && <WeekendSessionResults key={`${season}-${race.round}-sprint`} race={race} session="sprint" />}
    </section>
  )
}
