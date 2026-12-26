'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useHydrated } from '@/lib/use-hydrated'
import useSWR from 'swr'
import { moments } from '@/lib/race-moments'
import { localCall, type CallHistory } from '@/lib/call-client'
import { fetchJson } from '@/lib/api-client'
import ThemeToggle from '@/components/ui/ThemeToggle'

export default function MomentsPage() {
  const { data, error } = useSWR('/api/calls', fetchJson<CallHistory>, { errorRetryCount: 1 })
  const hydrated = useHydrated()
  const failed = hydrated && new URLSearchParams(window.location.search).get('login') === 'failed'
  const [week] = useState(() => Math.floor(Date.now() / 604800000))
  const calls = moments.map(item => {
    const saved = data?.history.find(entry => entry.slug === item.slug)
    return { item, choice: saved?.choice ?? (data?.signedIn || !hydrated ? undefined : localCall(item.slug)), time: saved?.answered_at, challenge: saved?.challenge }
  })
  const answered = calls.filter(call => call.choice !== undefined)
  const weekly = moments[hydrated ? week % moments.length : 0]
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
        <h2 className="font-semibold text-brand">This week’s classic</h2>
        <Link className="mt-2 block text-xl font-bold" href={'/moments/' + weekly.slug}>{weekly.question}</Link>
        <p className="mt-1 text-sm text-ink-muted">{weekly.circuit} · {weekly.season} · Lap {weekly.lap}</p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {calls.map(({ item, choice, time, challenge }) => (
          <article key={item.slug} className="glass space-y-3 rounded-2xl p-5">
            <p className="text-sm text-ink-muted">{item.circuit} · {item.season} · Lap {item.lap}</p>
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
