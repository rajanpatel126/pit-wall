'use client'

import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { Copy, Share2 } from 'lucide-react'
import { callAction, challengeFromHash, localCall } from '@/lib/call-client'
import { useCallHistory } from '@/lib/use-weekly-calls'
import type { CallSummary } from '@/lib/call-store'
import type { RaceMoment } from '@/lib/race-moments'
import { recordMoment } from './MomentMetrics'

export default function CallPanel({ moment, choice, review }: { moment: RaceMoment; choice: string; review: boolean }) {
  const { slug, choices } = moment
  const index = choices.indexOf(choice)
  const [result, setResult] = useState<CallSummary | undefined>(() => review ? { choice: index, votes: [] } : undefined)
  const [error, setError] = useState(false)
  const [link, setLink] = useState(() => challengeFromHash(window.location.hash) ? window.location.href : '')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const sent = useRef(false)
  const { data: account, mutate } = useCallHistory()
  const previous = review ? account?.history.find(entry => entry.slug === slug) : undefined

  useEffect(() => {
    if (review || sent.current) return
    sent.current = true
    const challenge = challengeFromHash(window.location.hash)
    const saved = account?.signedIn ? undefined : localCall(slug, index)
    const answer = () => callAction({ action: 'answer', slug, choice: index, challenge })
    const submit = async () => navigator.locks ? await navigator.locks.request('pit-wall-enrollment', answer) : await answer()
    void submit().then(response => {
      setResult(response)
      void mutate()
      if (response.challenge && !response.challenge.mine) recordMoment(slug, 'challenge_answered')
      void callAction({ action: 'reveal', slug }).catch(() => {})
    }).catch(() => {
      setError(true)
      if (saved !== undefined) setResult({ choice: saved, votes: [] })
    })
  }, [slug, index, review, mutate, account?.signedIn])

  async function challengeFriend() {
    setBusy(true)
    try {
      const { id } = await callAction<{ id: string }>({ action: 'challenge', slug })
      const url = new URL('/moments/' + slug + '?via=share#challenge=' + id, window.location.origin)
      window.history.replaceState(window.history.state, '', url)
      setLink(url.href)
      setResult(previous => previous && { ...previous, challenge: { id, mine: true, other: null } })
      void mutate()
      setMessage('Send this link to one friend. Their first call will appear here.')
    } catch { setMessage('Could not create a challenge. Try again.') }
    finally { setBusy(false) }
  }

  async function copy(native: boolean) {
    try {
      if (native && navigator.share) await navigator.share({ title: moment.question, url: link })
      else {
        await navigator.clipboard.writeText(link)
        setMessage('Challenge link copied.')
      }
      recordMoment(slug, 'share_completed', native ? 'native' : 'copy')
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setMessage('Select the link to copy it.')
    }
  }

  const match = result?.challenge
  const waiting = Boolean(match?.mine && match.other === null)
  const challengeId = match?.id ?? previous?.challenge
  const { data: update } = useSWR(challengeId && (waiting || !match) ? ['compare', slug, challengeId] : null,
    () => callAction<CallSummary>({ action: 'compare', slug, challenge: challengeId }),
    { refreshInterval: 15000, errorRetryCount: 1 })
  const comparison = update?.challenge ?? match
  const total = result?.votes.reduce((sum, value) => sum + value, 0) ?? 0
  return (
    <section className="glass space-y-4 rounded-2xl p-5 sm:p-6" aria-label="Your call and friend challenge">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Compare your call</h2>
          {result && result.choice !== index && <p className="mt-1 text-sm text-ink-secondary">Your first call counts. You chose {choices[result.choice]}.</p>}
        </div>
        {account?.google && !account.signedIn && <a className="dashboard-link" href={'/api/auth/google?moment=' + slug}>Save across devices with Google</a>}
        <Link href="/moments" className="dashboard-link">My calls</Link>
      </div>
      {total > 0 && result && <div className="space-y-2">
        <p className="text-sm text-ink-muted">{total} {total === 1 ? 'vote' : 'votes'} · First calls</p>
        {choices.map((label, i) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_1fr_auto] items-center gap-3 text-sm">
          <span>{label}</span><span className="h-2 rounded-full bg-surface-raised"><span className="block h-full rounded-full bg-accent" style={{ width: result.votes[i] / total * 100 + '%' }} /></span>
          <span className="tabular-nums">{result.votes[i]}</span>
        </div>)}
      </div>}
      {error && <p role="status" className="text-sm text-ink-muted">Shared votes are unavailable. {result ? 'Your call is available in this browser.' : 'Try again to save your call.'}</p>}
      {comparison?.other != null && result && <div className="rounded-xl bg-canvas p-4">
        <p className="font-semibold">{comparison.other === result.choice ? 'You made the same call' : 'You split the call'}</p>
        <p className="mt-1 text-sm text-ink-secondary">You chose {choices[result.choice]}. Your friend chose {choices[comparison.other]}.</p>
      </div>}
      {comparison?.mine && comparison.other === null && <p className="text-sm text-ink-secondary">Waiting for your friend. You can return to this challenge from My calls.</p>}
      {!error && result && !match && link && <p className="text-sm text-ink-muted">This challenge is closed or unavailable.</p>}
      {review && previous?.challenge && <a className="dashboard-link" href={'/moments/' + slug + '?via=share#challenge=' + previous.challenge}>Open challenge</a>}
      {review && !previous && <p className="text-sm text-ink-muted">Your call is saved in this browser. Shared challenges require a saved online call.</p>}
      {!error && result && (!review || previous) && (!comparison || comparison.other !== null) && <button type="button" disabled={busy} onClick={challengeFriend} className="min-h-11 rounded-xl bg-brand px-4 py-2 font-semibold text-brand-ink">{busy ? 'Creating…' : 'Challenge a friend'}</button>}
      {link && match?.mine && <div className="space-y-2">
        <input readOnly aria-label="Challenge link" onFocus={event => event.target.select()} value={link} className="w-full rounded-lg border border-border bg-canvas p-3 text-sm" />
        <div className="flex flex-wrap gap-4">
          <button className="dashboard-link" type="button" onClick={() => copy(false)}><Copy size={16} /> Copy challenge</button>
          <button className="dashboard-link" type="button" onClick={() => copy(true)}><Share2 size={16} /> Share challenge</button>
        </div>
      </div>}
      {account?.newsletter && <a className="dashboard-link" href={account.newsletter} rel="noreferrer">Get one race decision by email each week</a>}
      <p role="status" className="text-sm text-ink-secondary">{message}</p>
    </section>
  )
}
