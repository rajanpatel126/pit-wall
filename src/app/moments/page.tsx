'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useHydrated } from '@/lib/use-hydrated'
import { moments } from '@/lib/race-moments'
import { useWeeklyCalls } from '@/lib/use-weekly-calls'
import ThemeToggle from '@/components/ui/ThemeToggle'

function MomentLabel({ item }: { item: (typeof moments)[number] }) {
  return (
    <p className="text-sm text-ink-muted">
      <span className="whitespace-nowrap font-mono font-semibold text-brand">RD {item.round}</span>{' '}
      {item.circuit} · {item.season} · Lap {item.lap}
    </p>
  )
}

export default function MomentsPage() {
  const { data, error, calls, weekly } = useWeeklyCalls()
  const hydrated = useHydrated()
  const failed = hydrated && new URLSearchParams(window.location.search).get('login') === 'failed'
  const [season, setSeason] = useState('all')
  const [unanswered, setUnanswered] = useState(false)
  const seasons = [...new Set(moments.map(item => item.season))].sort((a, b) => b - a)
  const answered = calls.filter(call => call.choice !== undefined)
  const visible = calls.filter(call => (season === 'all' || String(call.item.season) === season) && (!unanswered || call.choice === undefined))
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="font-black uppercase">The Pit Wall</Link>
        <ThemeToggle />
      </header>
      <h1 className="text-3xl font-bold">My calls</h1>
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-ink-secondary">{answered.length} of {moments.length} decisions made</p>
        {data?.signedIn ? <form action="/api/auth/logout" method="post"><button className="dashboard-link">Sign out</button></form> :
          data?.google && <a className="dashboard-link" href="/api/auth/google">Save across devices with Google</a>}
      </div>
      {failed && <p role="alert">Sign-in was interrupted. Try again.</p>}
      {error && <p role="status">Shared history is unavailable. Showing calls from this browser.</p>}
      <section className="glass rounded-2xl border-t-2 border-t-brand p-5">
        <h2 className="font-semibold text-brand">Weekly challenge</h2>
        {weekly ? <>
          <Link className="mt-2 block text-xl font-bold" href={'/moments/' + weekly.item.slug + '?via=weekly'}>{weekly.item.question}</Link>
          <div className="mt-1"><MomentLabel item={weekly.item} /></div>
          {weekly.choice !== undefined && <div className="mt-3 text-sm text-ink-secondary">
            <p>Your first call · {weekly.item.choices[weekly.choice]}</p>
            <p>On track · {weekly.item.choices[weekly.item.actual]}</p>
            <Link className="dashboard-link mt-2" href={'/moments/' + weekly.item.slug + '?via=weekly'}>Review and challenge a friend</Link>
          </div>}
        </> : <p className="mt-2 text-sm text-ink-muted">Loading your challenge…</p>}
      </section>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">Season
          <select className="rounded-lg border border-border bg-surface px-3 py-2" value={season} onChange={event => setSeason(event.target.value)}>
            <option value="all">All seasons</option>
            {seasons.map(year => <option key={year} value={year}>{year}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={unanswered} onChange={event => setUnanswered(event.target.checked)} className="size-4 accent-brand" />
          Unanswered only
        </label>
        <span role="status" className="text-sm text-ink-muted">{visible.length} {visible.length === 1 ? 'decision' : 'decisions'}</span>
      </div>
      {visible.length === 0 && <p className="text-ink-secondary">You’ve answered every question in this selection.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map(({ item, choice, time, challenge }) => (
          <article key={item.slug} className="glass space-y-3 rounded-2xl p-5">
            <MomentLabel item={item} />
            <h2 className="text-lg font-semibold">{item.question}</h2>
            {choice !== undefined && <div className="text-sm text-ink-secondary">
              <p>Your first call · {item.choices[choice]}</p>
              <p>On track · {item.choices[item.actual]}</p>
              {time && <p className="mt-1 text-ink-muted">{new Date(time).toLocaleDateString()}</p>}
            </div>}
            {challenge && <a className="dashboard-link mr-4" href={'/moments/' + item.slug + '#challenge=' + challenge}>Open challenge</a>}
            <Link className="dashboard-link" href={'/moments/' + item.slug}>{choice === undefined ? 'Make your call' : 'Replay and challenge a friend'}</Link>
          </article>
        ))}
      </div>
      {data?.newsletter && <a className="dashboard-link mr-4" href={data.newsletter} rel="noreferrer">Get one race decision by email each week</a>}
      <Link className="dashboard-link" href="/">Open your Pit Wall</Link>
    </main>
  )
}
