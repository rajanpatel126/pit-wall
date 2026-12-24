'use client'

import Image from 'next/image'
import Link from 'next/link'
import { moments } from '@/lib/race-moments'
import { ArrowRight, Flag } from 'lucide-react'
import { useState } from 'react'
import { titleCase } from '@/lib/utils'

export default function NameEntry({ onComplete }: { onComplete: (name: string) => void }) {
  const [name, setName] = useState('')
  const trimmed = name.trim()

  return (
    <main className="mx-auto grid min-h-svh max-w-[100rem] lg:grid-cols-[1.15fr_1fr] lg:p-4">
      <div className="weekend-photo photo-ink relative flex min-h-56 flex-col justify-end overflow-hidden px-6 pb-6 pt-12 sm:min-h-72 lg:rounded-3xl lg:p-12">
        <Image src="/images/weekend-hero.webp" alt="" fill unoptimized fetchPriority="high" className="z-[-2] object-cover object-[68%_center]" />
        <p className="mb-2 flex items-center gap-2 font-mono text-xs tracking-wider uppercase text-ink-secondary"><Flag size={16} aria-hidden="true" /> Formula 1 dashboard</p>
        <h1 className="max-w-[9ch] text-5xl font-black leading-none tracking-[-0.065em] text-white sm:text-6xl lg:text-8xl">The Pit Wall</h1>
      </div>
      <div className="flex items-center justify-center px-5 py-10 sm:px-10 lg:py-16">
        <div className="w-full max-w-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Step 1 of 2</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Make it your Pit Wall</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">Set up your dashboard to follow race weekends and your favorite driver.</p>
          <form className="mt-7" onSubmit={event => { event.preventDefault(); if (trimmed) onComplete(trimmed) }}>
            <label htmlFor="profile-name" className="text-sm font-semibold">Your name</label>
            <input id="profile-name" type="text" autoComplete="given-name" value={name} onChange={event => setName(event.target.value)} maxLength={24} placeholder="e.g. Alex" className="mt-2 min-h-12 w-full rounded-xl border border-border bg-surface px-4 py-3 text-white placeholder:text-ink-muted" />
            {trimmed && <p className="mt-3 text-sm text-ink-muted [overflow-wrap:anywhere]"><span className="font-semibold text-brand">{titleCase(trimmed)}&apos;s</span> Pit Wall</p>}
            <button type="submit" disabled={!trimmed} className="mt-5 flex min-h-12 w-full items-center justify-between rounded-xl bg-brand px-4 py-3 text-sm font-bold text-brand-ink enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:bg-surface-raised disabled:text-ink-muted">Continue <ArrowRight size={18} aria-hidden="true" /></button>
          </form>
          <Link href={'/moments/' + moments[0].slug} className="dashboard-link mt-5">
            {moments[0].question} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  )
}
