'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import CallPanel from './CallPanel'
import MomentReplay from './MomentReplay'
import { challengeFromHash, localCall } from '@/lib/call-client'
import { useHydrated } from '@/lib/use-hydrated'
import { savedCall, useCallHistory } from '@/lib/use-weekly-calls'
import { recordMoment } from './MomentMetrics'
import { ArrowRight, RotateCcw, Share2 } from 'lucide-react'
import { constructorColour } from '@/lib/teams'
import { teamText } from '@/lib/theme'
import { chronologicalMoments, type RaceMoment } from '@/lib/race-moments'
import Link from 'next/link'
import { archiveAttribution } from '@/lib/history-source'

function seconds(ms: number) {
  return (Math.abs(ms) / 1000).toFixed(3) + ' s'
}

function GapChart({ moment }: { moment: RaceMoment }) {
  const { lead, rival, gaps, after } = moment
  const frames = gaps.filter(row => row.lap >= moment.lap && row.lap <= after.lap)
  const [selected, setSelected] = useState(moment.before)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!playing) return
    const next = gaps.find(row => row.lap > selected.lap && row.lap <= after.lap)
    if (!next) return
    const timer = setTimeout(() => {
      setSelected(next)
      if (next.lap === after.lap) setPlaying(false)
    }, frames.length > 6 ? 550 : 1050)
    return () => clearTimeout(timer)
  }, [playing, selected, gaps, after.lap, frames.length])
  const inspected = useRef(false)
  const maximum = Math.max(1, ...gaps.map(row => Math.abs(row.gapMs)))
  return (
    <section className="glass rounded-2xl p-4 sm:p-6" aria-labelledby="gap-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="gap-title" className="text-xl font-bold">Who crossed first?</h2>
        <button type="button" className="dashboard-link" onClick={() => {
          if (selected.lap >= after.lap) setSelected(moment.before)
          setPlaying(!playing)
        }}>{playing ? 'Pause replay' : selected.lap >= after.lap ? 'Replay decision' : 'Play replay'}</button>
      </div>
      <div className="mt-3 rounded-xl bg-canvas p-4 tabular-nums">
        <p className="font-semibold">Lap {selected.lap} · {selected.gapMs < 0 ? lead.name : rival.name} ahead by {seconds(selected.gapMs)}</p>
        <p className="text-sm text-ink-muted">{[lead, rival].filter(driver => selected.lap === driver.stopLap).map(driver => driver.name).join(' and ') || 'Recorded lap start'}{selected.lap === lead.stopLap || selected.lap === rival.stopLap ? ' · Pit stop this lap' : ''}</p>
      </div>
      <p className="mt-1 text-sm text-ink-muted">Gap at the start of each lap. Select a lap to inspect the timestamps.</p>
      <div className="mt-4 grid grid-cols-[3rem_1fr_1fr] gap-2 text-xs font-semibold">
        <span>Lap</span>
        <span className="text-right" style={{ color: teamText(constructorColour(lead.constructorId)) }}>{lead.name} ahead</span>
        <span style={{ color: teamText(constructorColour(rival.constructorId)) }}>{rival.name} ahead</span>
      </div>
      <div className="mt-2 max-h-[28rem] space-y-1 overflow-y-auto" role="region" aria-label="Lap comparison" tabIndex={0}>
        {gaps.map(row => {
          const first = row.gapMs < 0 ? lead : rival
          const gap = seconds(row.gapMs)
          return (
            <button key={row.lap} type="button" aria-pressed={row.lap === selected.lap}
              aria-label={'Lap ' + row.lap + ', ' + (row.gapMs === 0 ? 'level' : first.name + ' ahead by ' + gap)}
              onClick={() => {
                setPlaying(false)
                setSelected(row)
                if (!inspected.current) recordMoment(moment.slug, 'evidence_opened', 'lap')
                inspected.current = true
              }}
              className="grid min-h-10 w-full grid-cols-[3rem_1fr_1fr] items-center gap-2 rounded-md text-sm tabular-nums hover:bg-surface-raised aria-pressed:bg-surface-raised">
              <span className="font-mono text-ink-secondary">{row.lap}</span>
              <span className="col-span-2 grid grid-cols-2 divide-x divide-border">
                {[lead, rival].map(driver => (
                  <span key={driver.id} className={'flex min-h-6 items-center gap-1.5 px-1 ' + (driver === lead ? 'flex-row-reverse' : '')}>
                    {first === driver && (
                      <>
                        <span className="h-2 rounded-sm" style={{ background: constructorColour(driver.constructorId), width: Math.abs(row.gapMs) / maximum * 100 + '%' }} />
                        <span className="shrink-0 text-xs font-semibold">{gap}</span>
                      </>
                    )}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 rounded-xl bg-canvas p-3 text-sm tabular-nums" aria-live="polite">
        <p className="font-semibold">Lap {selected.lap} · Recorded starts in UTC</p>
        <div className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-ink-secondary">
          <span>{lead.name} {selected.lead}</span><span>{rival.name} {selected.rival}</span>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-muted">The gap is the difference between the two recorded lap starts. It includes time spent in the pits and is not a live interval.</p>
    </section>
  )
}

export default function Decision({ moment }: { moment: RaceMoment }) {
  return (
    <Suspense fallback={<DecisionContent moment={moment} weekly={false} />}>
      <DecisionRoute moment={moment} />
    </Suspense>
  )
}

function DecisionRoute({ moment }: { moment: RaceMoment }) {
  const params = useSearchParams()
  return <DecisionContent moment={moment} weekly={params.get('via') === 'weekly'} />
}

function DecisionContent({ moment, weekly }: { moment: RaceMoment; weekly: boolean }) {
  const [attempt, setChoice] = useState<string | null>()
  const hydrated = useHydrated()
  const challenged = hydrated && Boolean(challengeFromHash(window.location.hash))
  const checkHistory = weekly && hydrated && !challenged
  const { data, error } = useCallHistory(checkHistory)
  const saved = checkHistory && (data || error) ? savedCall(moment.slug, data, localCall(moment.slug)) : undefined
  const first = attempt === undefined ? saved?.choice : undefined
  const review = first !== undefined
  const choice = first !== undefined ? moment.choices[first] : attempt ?? null
  const revealed = useRef(false)
  const decided = useRef(false)
  const [shareMessage, setShareMessage] = useState('')
  const { lead, rival, before, after } = moment
  const url = '/moments/' + moment.slug
  const next = chronologicalMoments[(chronologicalMoments.findIndex(item => item.slug === moment.slug) + 1) % chronologicalMoments.length]

  function reveal(label: string) {
    setChoice(label)
    if (label && !decided.current) {
      recordMoment(moment.slug, 'decision_made', label)
      decided.current = true
    }
    if (!revealed.current) recordMoment(moment.slug, 'outcome_view', label ? 'choice' : 'skip')
    revealed.current = true
  }

  async function share() {
    const link = new URL(url + '?via=share', window.location.origin).href
    try {
      if (navigator.share) {
        await navigator.share({ title: moment.question, url: link })
        recordMoment(moment.slug, 'share_completed', 'native')
      } else {
        await navigator.clipboard.writeText(link)
        recordMoment(moment.slug, 'share_completed', 'copy')
        setShareMessage('Link copied')
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setShareMessage(link)
    }
  }

  return (
    <article className="space-y-5">
      <div className="glass rounded-2xl border-t-2 border-t-brand p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand">RD {moment.round} · {moment.season} {moment.raceName} · Lap {moment.lap}</p>
        {challenged && choice === null && <p className="mt-3 font-semibold text-accent">A friend challenged you. Make your call to compare.</p>}
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">{moment.question}</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-secondary">{moment.context}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {[lead, rival].map(driver => (
            <div key={driver.id} className="rounded-xl border-t-2 bg-canvas p-3 sm:p-4" style={{ borderColor: constructorColour(driver.constructorId) }}>
              <p className="text-xs text-ink-muted">{driver.team} · #{driver.number}</p>
              <p className="mt-1 text-lg font-bold">{driver.name}</p>
              <p className="text-sm text-ink-secondary">{(driver === lead) === (before.gapMs < 0) ? 'Ahead' : seconds(before.gapMs) + ' behind'}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-muted">At the start of lap {before.lap}</p>
        {checkHistory && !data && !error ? <p className="mt-6 text-ink-muted">Checking your first call…</p> : choice === null ? (
          <div className="mt-6 grid grid-cols-2 gap-3">
            {moment.choices.map((label, index) => (
              <button key={label} type="button" onClick={() => reveal(label)}
                className={'min-h-12 rounded-xl px-3 py-2 font-bold ' + (index === 0 ? 'bg-brand text-brand-ink' : 'border border-border bg-surface-raised')}>
                {label}
              </button>
            ))}
            <button type="button" onClick={() => reveal('')} className="col-span-2 justify-self-center text-sm text-ink-muted underline underline-offset-4">Skip to the outcome</button>
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <p className="font-medium">{choice ? 'Your call: ' + choice : 'Outcome'}</p>
            <button type="button" onClick={() => setChoice(null)} className="dashboard-link"><RotateCcw size={15} aria-hidden="true" /> Try again</button>
          </div>
        )}
      </div>
      {choice !== null && (
        <>
          <section className="glass rounded-2xl p-5 sm:p-6" aria-live="polite">
            <h2 className="text-xl font-bold">{moment.outcome}</h2>
            <p className="mt-2 leading-relaxed text-ink-secondary">
              {rival.name} stopped on lap {rival.stopLap}. {lead.name} stopped on lap {lead.stopLap}.
              At the start of lap {after.lap}, {after.gapMs > 0 ? rival.name : lead.name} was {seconds(after.gapMs)} ahead.
              The gap swung by {seconds(after.gapMs - before.gapMs)} from the start of lap {before.lap}.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[rival, lead].map(driver => (
                <div key={driver.id} className="rounded-xl bg-canvas p-4">
                  <p className="font-semibold">{driver.name} · {/^[0-9]+$/.test(driver.finish) ? 'P' + driver.finish : driver.finish}</p>
                  <p className="mt-1 text-sm text-ink-muted">Lap {driver.stopLap} · {driver.compound} tyres{driver.laneSeconds !== undefined && ' · ' + driver.laneSeconds.toFixed(1) + ' s in pit lane'}</p>
                </div>
              ))}
            </div>
          </section>
          <MomentReplay moment={moment} />
          <GapChart moment={moment} />
          {choice && <CallPanel key={review ? 'review' : choice} moment={moment} choice={choice} review={review} />}
          <section className="grid gap-3 sm:grid-cols-2" aria-label="Two perspectives">
            <div className="glass rounded-2xl p-5"><h2 className="font-bold text-accent">The Strategist</h2><p className="mt-2 text-sm leading-relaxed text-ink-secondary">{moment.strategy}</p></div>
            <div className="glass rounded-2xl p-5"><h2 className="font-bold text-brand">The Reality Check</h2><p className="mt-2 text-sm leading-relaxed text-ink-secondary">{moment.reality}</p></div>
          </section>
          <p className="text-sm text-ink-muted">The timing shows what happened. It cannot tell us what a different call would have done.</p>
          <Link href={'/moments/' + next.slug} className="dashboard-link">Next decision · {next.circuit} {next.season} <ArrowRight size={16} aria-hidden="true" /></Link>
        </>
      )}
      <footer className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={share} className="dashboard-link"><Share2 size={16} aria-hidden="true" /> Share this decision <ArrowRight size={16} aria-hidden="true" /></button>
        <span role="status" className="break-all text-sm text-ink-secondary">{shareMessage}</span>
        <p className="text-xs text-ink-muted">
          Timing by {['laps', 'pit', 'stints'].map((endpoint, index) => (
            <span key={endpoint}>{index > 0 && ' / '}<a className="underline underline-offset-2" href={'https://api.openf1.org/v1/' + endpoint + '?session_key=' + moment.session}>{index === 0 ? 'OpenF1 ' : ''}{endpoint}</a></span>
          ))} · Results by <a className="underline underline-offset-2" href={archiveAttribution.sourceUrl}>{archiveAttribution.publisher}</a> (<a className="underline underline-offset-2" href={archiveAttribution.licenseUrl}>{archiveAttribution.license}</a>)
        </p>
      </footer>
    </article>
  )
}
