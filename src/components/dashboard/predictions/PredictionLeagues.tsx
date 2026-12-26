'use client'

import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { Copy, Link2, Trophy, Users } from 'lucide-react'
import { usePitWallStore } from '@/lib/store'
import { fetchJson } from '@/lib/api-client'
import { useSeason } from '@/lib/use-season'
import { inviteFromFragment, leagueInvitePath } from '@/lib/league-invite'
import type { LeagueDetail, LeagueSummary, LeagueRound, Podium } from '@/lib/league-types'

interface LeagueListResponse { configured: boolean; local?: boolean; leagues: LeagueSummary[]; leagueId?: string }
interface LeagueDetailResponse { configured: boolean; detail: LeagueDetail }
interface ActionResponse { leagueId?: string; invite?: string; saved?: boolean; error?: string }

async function sendAction(body: object): Promise<ActionResponse> {
  const response = await fetch('/api/leagues', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await response.json() as ActionResponse
  if (!response.ok) throw new Error(data.error ?? 'Request failed')
  return data
}

async function enroll(): Promise<LeagueListResponse> {
  const request = async () => {
    const response = await fetch('/api/leagues', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'enroll' }), signal: AbortSignal.timeout(30_000),
    })
    if (!response.ok) throw new Error('League enrollment unavailable')
    return response.json()
  }
  // First visits in two tabs must share the cookie issued by the first response.
  return navigator.locks ? navigator.locks.request('pit-wall-enrollment', request) : request()
}

function LeagueSettings({ league, onRemoved }: { league: LeagueSummary; onRemoved: () => Promise<void> }) {
  const [confirmation, setConfirmation] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const action = league.owner ? 'delete' : 'leave'
  const label = league.owner ? 'Delete league' : 'Leave league'
  async function remove(event: React.FormEvent) {
    event.preventDefault()
    if (pending || confirmation !== league.name) return
    setPending(true)
    setError('')
    try {
      await sendAction({ action, leagueId: league.id, confirmation })
      await onRemoved()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to update membership.')
      setPending(false)
    }
  }
  return (
    <details className="rounded-xl border border-border p-4">
      <summary className="cursor-pointer font-semibold text-white">League settings</summary>
      <form onSubmit={remove} className="mt-4 space-y-3">
        <p className="text-sm text-ink-secondary break-words">
          {league.owner
            ? `Deleting ${league.name} (${league.season}) permanently removes all members’ predictions and scores and disables invitations.`
            : `Leaving ${league.name} (${league.season}) permanently removes your predictions and scores from this league.`}
        </p>
        <label className="flex flex-col gap-2 text-sm text-ink-muted break-words">
          Type {league.name} to confirm
          <input autoComplete="off" value={confirmation} onChange={event => setConfirmation(event.target.value)}
            className="min-w-0 max-w-md rounded-lg border border-border bg-surface px-3 py-2 text-white" />
        </label>
        <button type="submit" disabled={pending || confirmation !== league.name}
          className="rounded-lg border border-red-500 px-4 py-2 font-semibold text-white disabled:opacity-40">
          {pending ? 'Updating…' : label}
        </button>
        {error && <p role="alert" className="text-sm text-ink-secondary">{error}</p>}
      </form>
    </details>
  )
}

function PublicName({ league, onSaved }: { league: LeagueSummary; onSaved: () => Promise<unknown> }) {
  const suggested = usePitWallStore(state => state.userName)
  const [name, setName] = useState(league.displayName.startsWith('Fan ') ? suggested : league.displayName)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  async function save(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    try {
      await sendAction({ action: 'nickname', leagueId: league.id, name })
      await onSaved()
      setMessage('Public nickname updated.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save nickname.') }
    finally { setPending(false) }
  }
  return (
    <details className="rounded-xl border border-border p-4">
      <summary className="cursor-pointer font-semibold">Choose a public nickname</summary>
      <form onSubmit={save} className="mt-3 space-y-3">
        <p className="text-sm text-ink-muted">Everyone in PIT-League can see this name. You can keep your generated alias instead.</p>
        <label className="flex max-w-md flex-col gap-2 text-sm">Public nickname
          <input value={name} maxLength={24} onChange={event => setName(event.target.value)} className="rounded-lg border border-border bg-surface p-3" />
        </label>
        <button disabled={pending || !name.trim()} className="dashboard-link">Save nickname</button>
        <p role="status" className="text-sm text-ink-secondary">{message}</p>
      </form>
    </details>
  )
}

function ReportName({ leagueId, memberId }: { leagueId: string; memberId: string }) {
  const [status, setStatus] = useState('')
  async function report() {
    setStatus('Sending…')
    try {
      await sendAction({ action: 'report', leagueId, memberId })
      setStatus('Reported')
    } catch { setStatus('Try again') }
  }
  return <button type="button" disabled={status === 'Reported' || status === 'Sending…'} onClick={report}
    className="block text-xs text-ink-muted underline underline-offset-2">{status || 'Report name'}</button>
}

function PickForm({ detail, round, onSaved }: { detail: LeagueDetail; round: LeagueRound; onSaved: () => Promise<unknown> }) {
  const existing = detail.picks.find(pick => pick.memberId === detail.league.memberId && pick.round === round.round)
  const [podium, setPodium] = useState<Podium>(existing?.podium ?? ['', '', ''])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const locked = round.locked || Date.parse(round.deadline) <= now
  useEffect(() => {
    if (locked && !round.locked) void onSaved()
  }, [locked, round.locked, onSaved])
  const valid = podium.every(Boolean) && new Set(podium).size === 3

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      await sendAction({ action: 'predict', leagueId: detail.league.id, round: round.round, podium })
      setMessage('Prediction saved.')
      await onSaved()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Prediction could not be saved') } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-white/10 p-4 space-y-4">
      <div><h3 className="font-bold text-white">Your podium prediction</h3><p className="text-xs text-ink-muted mt-1">{locked ? 'Predictions are locked.' : `Submit before ${new Date(round.deadline).toLocaleString()} (local time)`}</p></div>
      <div className="grid sm:grid-cols-3 gap-3">
        {podium.map((code, index) => <label key={index} className="flex flex-col gap-1 text-sm text-ink-muted">{['Winner', 'Second place', 'Third place'][index]}<select aria-label={['Winner', 'Second place', 'Third place'][index]} value={code} disabled={locked || saving} onChange={event => { const next = [...podium] as Podium; next[index] = event.target.value; setPodium(next) }} className="min-w-0 bg-surface border border-white/20 rounded-lg px-3 py-2 text-white disabled:opacity-60"><option value="">Choose driver</option>{detail.drivers.map(driver => <option key={driver.code} value={driver.code} disabled={podium.some((selected, i) => i !== index && selected === driver.code)}>{driver.name}</option>)}</select></label>)}
      </div>
      {!locked && <button type="submit" disabled={!valid || saving} className="px-4 py-2 rounded-lg border border-accent/50 bg-accent/10 text-accent font-semibold disabled:opacity-40">{saving ? 'Saving…' : existing ? 'Update prediction' : 'Save prediction'}</button>}
      {message && <p role="status" className="text-sm text-ink-secondary">{message}</p>}
    </form>
  )
}

function LeagueView({ detail, invite, onInvite, onSaved }: { detail: LeagueDetail; invite: string | null; onInvite: (code: string) => void; onSaved: () => Promise<unknown> }) {
  const [roundNumber, setRoundNumber] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [rotating, setRotating] = useState(false)
  const { league, rounds, leaderboard, picks, members } = detail
  const ownScore = leaderboard.find(member => member.id === league.memberId)
  const round = rounds.find(item => item.round === roundNumber) ?? rounds.find(item => !item.locked) ?? rounds.at(-1)
  const revealed = round?.locked ? picks.filter(pick => pick.round === round.round) : []

  async function newInvite() {
    setRotating(true)
    try { const result = await sendAction({ action: 'invite', leagueId: league.id }); if (result.invite) onInvite(result.invite); setMessage('New invitation generated.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Invitation unavailable') } finally { setRotating(false) }
  }

  async function copyInvite(mode: 'code' | 'link') {
    if (!invite) return
    try {
      const value = mode === 'link' ? new URL(leagueInvitePath(invite), window.location.origin).href : invite
      await navigator.clipboard.writeText(value)
      setMessage(mode === 'link' ? 'Invitation link copied.' : 'Invite copied.')
    } catch { setMessage('Select and copy the invite code.') }
  }

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap justify-between items-start gap-3"><div className="min-w-0"><h3 className="flex items-center gap-2 text-xl font-bold text-white"><Users size={20} aria-hidden="true" className="shrink-0" /><span className="min-w-0 break-words">{league.name}</span></h3><p className="mt-1 text-sm text-ink-muted break-words">{league.global ? 'Global · ' : 'Private · '}{league.season} · {members.length} member{members.length === 1 ? '' : 's'} · {league.displayName}</p></div>{league.owner && <button disabled={rotating} type="button" onClick={newInvite} className="px-3 py-2 rounded-lg border border-white/15 text-sm text-white">{rotating ? 'Generating…' : 'Generate new invite'}</button>}</div>
      {ownScore && <p className="font-semibold text-accent">Your score · {ownScore.points} pts</p>}
      {league.global && <PublicName league={league} onSaved={onSaved} />}
      {league.global && <p className="text-sm text-ink-muted">You joined automatically. Your public alias is {league.displayName}. Your browser keeps your membership.</p>}
      {league.owner && <p className="text-xs text-ink-muted">Generating a new invite invalidates previous invite codes. Existing members retain access.</p>}
      {invite && <div className="flex flex-wrap items-center gap-3 bg-white/5 border border-white/15 p-3 rounded-lg"><code className="text-sm text-white break-all">{invite}</code><button type="button" onClick={() => void copyInvite('code')} className="flex gap-2 items-center text-sm text-accent"><Copy size={15} aria-hidden="true" />Copy invite</button><button type="button" onClick={() => void copyInvite('link')} className="flex gap-2 items-center text-sm text-accent"><Link2 size={15} aria-hidden="true" />Copy invitation link</button></div>}
      {message && <p role="status" className="text-sm text-ink-muted">{message}</p>}
      {!round ? <p className="text-ink-muted">The season schedule is not available yet.</p> : <><div className="flex flex-col gap-1"><label htmlFor="prediction-round" className="text-sm text-ink-muted">Race</label><select id="prediction-round" value={round.round} onChange={event => setRoundNumber(Number(event.target.value))} className="bg-surface border border-white/20 rounded-lg px-3 py-2 text-white w-full sm:max-w-md">{rounds.map(item => <option key={item.round} value={item.round}>Round {item.round} — {item.name}{item.locked ? ' (locked)' : ''}</option>)}</select></div><PickForm key={`${league.id}-${round.round}`} detail={detail} round={round} onSaved={onSaved} /></>}
      <div className="rounded-xl overflow-hidden border border-white/10"><div className="flex gap-2 items-center p-4 border-b border-white/10"><Trophy size={18} className="text-accent" aria-hidden="true" /><h3 className="font-bold text-white">League leaderboard</h3></div><div className="max-h-96 overflow-auto" tabIndex={0} role="region" aria-label="League standings"><table className="w-full min-w-[320px] text-left text-sm"><thead className="sticky top-0 text-ink-muted bg-surface"><tr><th scope="col" className="p-3">Member</th><th scope="col" className="p-3">Scored races</th><th scope="col" className="p-3">Points</th></tr></thead><tbody className="divide-y divide-white/10">{leaderboard.map(member => <tr key={member.id}><td className="p-3 max-w-56 break-words">{member.displayName}{member.id === league.memberId ? ' (you)' : ''}{league.global && member.id !== league.memberId && <ReportName leagueId={league.id} memberId={member.id} />}</td><td className="p-3 tabular-nums">{member.scoredPicks}</td><td className="p-3 font-bold tabular-nums">{member.points}</td></tr>)}</tbody></table></div><p className="text-xs text-ink-muted p-3">Exact podium position = 3 points. Correct driver in another podium position = 1 point. {detail.scoringAvailable ? 'Scores use published official results.' : 'Some race results are temporarily unavailable.'}</p></div>
      {round && <div className="rounded-xl border border-white/10 p-4"><h3 className="font-semibold text-white">Round predictions</h3>{round.locked ? revealed.length ? <ul className="mt-3 space-y-2">{revealed.map(pick => <li key={pick.memberId} className="text-sm text-ink-secondary flex flex-wrap justify-between gap-2"><span className="min-w-0 break-words">{members.find(member => member.id === pick.memberId)?.displayName}</span><span className="font-mono shrink-0">{pick.podium.join(' · ')}</span></li>)}</ul> : <p className="text-sm text-ink-muted mt-2">Nobody has submitted a prediction.</p> : <p className="text-sm text-ink-muted mt-2">Other members&apos; picks are revealed after the race deadline.</p>}</div>}
    </div>
  )
}

export default function PredictionLeagues() {
  const { current, season, automatic } = useSeason()
  const { userName } = usePitWallStore()
  const panel = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(false)
  const [initialInvite] = useState(() => typeof window === 'undefined' ? null : inviteFromFragment(window.location.hash))
  const [invitationPending, setInvitationPending] = useState(Boolean(initialInvite))
  const [opened, setOpened] = useState(Boolean(initialInvite))
  const [selection, setSelection] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [displayName, setDisplayName] = useState(userName)
  const [inviteInput, setInviteInput] = useState(initialInvite ?? '')
  const [leagueSeasonChoice, setLeagueSeason] = useState<number | null>(null)
  const leagueSeason = leagueSeasonChoice !== null && leagueSeasonChoice >= current && leagueSeasonChoice <= current + 1 ? leagueSeasonChoice : Math.max(current, season)
  const [invite, setInvite] = useState<{ leagueId: string; code: string } | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const { data, error, isLoading, mutate } = useSWR(['pit-league', automatic], enroll, { revalidateOnFocus: false, errorRetryCount: 1 })
  const leagues = data?.leagues ?? []
  const leagueId = leagues.find(league => league.id === selection)?.id ?? data?.leagueId ?? leagues[0]?.id
  const { data: leagueResponse, error: detailError, isLoading: detailLoading, mutate: refresh } = useSWR(
    opened && leagueId ? `/api/leagues?league=${encodeURIComponent(leagueId)}` : null,
    fetchJson<LeagueDetailResponse>,
    { refreshInterval: inView ? 60_000 : 0, revalidateOnFocus: inView, revalidateOnReconnect: inView, errorRetryCount: 1 },
  )

  useEffect(() => {
    if (!opened || !panel.current) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(panel.current)
    return () => observer.disconnect()
  }, [opened])

  useEffect(() => {
    if (inView && leagueId && !document.hidden) void refresh()
  }, [inView, leagueId, refresh])

  useEffect(() => {
    if (!initialInvite || inviteFromFragment(window.location.hash) !== initialInvite) return
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#predictions`)
    document.getElementById('predictions')?.scrollIntoView({ block: 'start' })
  }, [initialInvite])

  async function perform(action: 'create' | 'join') {
    setPending(true)
    setMessage('')
    try {
      const result = await sendAction(action === 'create' ? { action, name, displayName, season: leagueSeason } : { action, invite: inviteInput, displayName })
      if (result.leagueId) { setSelection(result.leagueId); if (result.invite) setInvite({ leagueId: result.leagueId, code: result.invite }) }
      if (action === 'join') { setInvitationPending(false); setInviteInput('') }
      setMessage(action === 'create' ? 'League created.' : 'League joined.')
      await mutate()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Request failed') } finally { setPending(false) }
  }

  async function onRemoved() {
    const removed = leagueResponse?.detail.league
    if (!removed || !data) return
    setSelection(null)
    setInvite(null)
    setMessage(removed.owner ? 'League deleted.' : 'You left the league.')
    await mutate({ ...data, leagues: leagues.filter(item => item.id !== removed.id) }, { revalidate: false })
    await refresh(undefined, { revalidate: false })
  }

  return (
    <section ref={panel} className="glass rounded-2xl p-5 md:p-8 border-t-2 border-t-accent" aria-labelledby="predictions-title">
      <div className="flex flex-wrap items-start gap-3 justify-between"><div><h2 id="predictions-title" className="text-2xl font-bold text-white">Prediction leagues</h2><p className="text-sm text-ink-muted mt-1">Pick the podium before the Grand Prix starts. Compete in PIT-League or invite friends to a private league.</p></div>{!opened && <button type="button" onClick={() => setOpened(true)} className="px-4 py-2 rounded-lg border border-accent/50 bg-accent/10 text-accent font-semibold">Open predictions</button>}</div>
      {opened && (isLoading ? <p role="status" className="mt-5 text-ink-muted">Loading leagues…</p> : error ? <p role="status" className="mt-5 text-ink-muted">Leagues are temporarily unavailable. <button type="button" className="text-accent underline" onClick={() => void mutate()}>Retry</button></p> : !data?.configured ? <p role="status" className="mt-5 text-ink-muted">Online prediction leagues are not available yet.</p> : <>
        {data.local && <p className="mt-4 text-xs text-ink-muted">Local leagues are stored on this computer. Shared online leagues require a hosted PostgreSQL database.</p>}
        {leagues.length > 0 && <label className="flex flex-col gap-1 mt-5 text-sm text-ink-muted">Your leagues<select aria-label="Your leagues" value={leagueId} onChange={event => setSelection(event.target.value)} className="bg-surface border border-white/20 rounded-lg px-3 py-2 text-white w-full sm:max-w-md">{leagues.map(league => <option key={league.id} value={league.id}>{league.name} · {league.season}{league.global ? ' · Global' : ' · Private'}</option>)}</select></label>}
        {detailLoading && <p role="status" className="mt-5 text-ink-muted">Loading league…</p>}
        {detailError && <p role="status" className="mt-5 text-ink-muted">League details temporarily unavailable. <button type="button" className="text-accent underline" onClick={() => void refresh()}>Retry</button></p>}
        {message && <p role="status" className="mt-4 text-sm text-ink-secondary">{message}</p>}
        {leagueResponse?.detail && <LeagueView key={leagueResponse.detail.league.id} detail={leagueResponse.detail} invite={invite?.leagueId === leagueId ? invite.code : null} onInvite={code => setInvite({ leagueId: leagueResponse.detail.league.id, code })} onSaved={refresh} />}
        {leagueResponse?.detail && !leagueResponse.detail.league.global && <LeagueSettings key={leagueId} league={leagueResponse.detail.league} onRemoved={onRemoved} />}
        <details open={leagues.length === 0 || invitationPending ? true : undefined} className="mt-6 rounded-xl border border-white/10 p-4"><summary className="font-bold cursor-pointer text-white">Create or join a private league</summary>{invitationPending && <p className="text-sm text-ink-muted mt-3">Your invitation code is ready. Enter a display name and choose Join league.</p>}<label className="flex flex-col gap-1 text-sm text-ink-muted mt-4">Your display name<input value={displayName} maxLength={40} onChange={event => setDisplayName(event.target.value)} className="bg-surface border border-white/20 rounded-lg px-3 py-2 text-white" /></label><div className="grid md:grid-cols-2 gap-4 mt-4">
          <form className="space-y-3" onSubmit={event => { event.preventDefault(); void perform('create') }}><label className="flex flex-col gap-1 text-sm text-ink-muted">League name<input value={name} maxLength={60} onChange={event => setName(event.target.value)} className="bg-surface border border-white/20 rounded-lg px-3 py-2 text-white" required /></label><label className="flex flex-col gap-1 text-sm text-ink-muted">Season<select aria-label="League season" value={leagueSeason} onChange={event => setLeagueSeason(Number(event.target.value))} className="bg-surface border border-white/20 rounded-lg px-3 py-2 text-white"><option value={current}>{current}</option><option value={current + 1}>{current + 1}</option></select></label><button type="submit" disabled={pending || !name.trim() || !displayName.trim()} className="px-4 py-2 rounded-lg border border-accent/50 bg-accent/10 text-accent disabled:opacity-40">Create league</button></form>
          <form className="space-y-3" onSubmit={event => { event.preventDefault(); void perform('join') }}><label className="flex flex-col gap-1 text-sm text-ink-muted">Invitation code<input value={inviteInput} maxLength={22} onChange={event => setInviteInput(event.target.value)} autoComplete="off" className="bg-surface border border-white/20 rounded-lg px-3 py-2 text-white" required /></label><button type="submit" disabled={pending || !inviteInput.trim() || !displayName.trim()} className="px-4 py-2 rounded-lg border border-white/20 text-white disabled:opacity-40">Join league</button></form>
        </div><p className="text-xs text-ink-muted mt-4">Your league membership is linked to this browser. Keep its session cookie to retain access.</p></details>
      </>)}
    </section>
  )
}
