'use client'

import CountryFlag from '@/components/ui/CountryFlag'
import { teamText } from '@/lib/theme'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { Suspense } from 'react'
import useSWR from 'swr'
import { ArrowLeft } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { DRIVERS, TEAMS, driverNumberForSeason } from '@/lib/teams'
import { fetchJson } from '@/lib/api-client'
import { seasonUrl } from '@/lib/season'

interface RaceEntry {
  round: string
  gp: string
  pos: number | null
  dnf: boolean
  statusLabel?: string | null
  pts: number | null
}

interface DriverData {
  position: number | null
  points: number | null
  seasonWins: number | null
  rounds: number | null
  careerWins: number | null
  careerPoles: number | null
  constructorName: string | null
  form: RaceEntry[]
}

function DriverDetailContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const code = (params.code as string)?.toUpperCase()
  const season = Number(searchParams.get('season') ?? 2026)

  const driver = DRIVERS.find(d => d.code === code)
  const team = driver ? TEAMS[driver.teamId] : null
  const accentColour = team?.primary ?? '#E30118'
  const number = driver ? (driverNumberForSeason(driver, season) ?? driver.number) : null

  const { data, isLoading } = useSWR(
    code ? seasonUrl(`/api/driver?code=${encodeURIComponent(code)}&full=true`, season) : null,
    fetchJson<DriverData>,
    { refreshInterval: 0 }
  )

  if (!driver || !team) {
    return (
      <div className="flex items-center justify-center h-64 text-ink-muted">
        Driver not found.
      </div>
    )
  }

  const races: RaceEntry[] = data?.form ?? []
  const cumulative = races.reduce<{ gp: string; pts: number; round: string }[]>((acc, r) => {
    const prev = acc.at(-1)?.pts ?? 0
    acc.push({ gp: r.gp.replace(' GP', ''), pts: prev + (r.pts ?? 0), round: r.round })
    return acc
  }, [])

  const wins = races.filter(r => r.pos === 1).length
  const podiums = races.filter(r => r.pos !== null && r.pos <= 3).length
  const dnfs = races.filter(r => r.dnf).length

  const posColour = (pos: number | null) => {
    if (pos === null) return 'var(--border)'
    if (pos === 1) return '#ffd700'
    if (pos <= 3) return '#cd7f32'
    if (pos <= 10) return '#22c55e'
    return 'var(--text-muted)'
  }

  return (
    <div className="min-h-screen bg-canvas text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-canvas border-b border-white/10 px-[clamp(1rem,5vw,5rem)] py-3 flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-ink-muted hover:text-white transition-colors text-sm"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <span className="text-ink-muted">·</span>
        <span className="text-ink-muted text-sm">{season} Season</span>
      </header>

      <main className="max-w-[80rem] mx-auto px-[clamp(1rem,5vw,5rem)] py-10 space-y-10">
        {/* Driver identity */}
        <div
          className="glass rounded-2xl p-5 sm:p-8 md:p-12 border-t-2"
          style={{ borderTopColor: accentColour, boxShadow: `0 0 60px ${accentColour}1a` }}
        >
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 md:gap-x-6">
            <span
              className="text-4xl leading-none md:row-span-3 md:self-start md:text-[clamp(5rem,12vw,9rem)]"
              style={{ color: teamText(accentColour), textShadow: `0 0 60px ${accentColour}44` }}
            >
              {number ?? '—'}
            </span>
            <span
              className="justify-self-start rounded px-2 py-0.5 text-xs font-bold tracking-widest"
              style={{ background: 'var(--brand)', color: 'var(--brand-ink)' }}
            >
              {code}
            </span>
            <h1 className="col-span-2 text-[clamp(1.875rem,8vw,3rem)] font-bold leading-tight text-balance wrap-anywhere md:col-span-1 md:text-[clamp(3rem,5.5vw,4.5rem)]">
              {driver.firstName}{' '}
              <span style={{ color: teamText(accentColour) }}>{driver.lastName}</span>
            </h1>
            <p className="col-span-2 text-xs tracking-wider uppercase text-ink-muted wrap-anywhere md:col-span-1 md:text-sm md:tracking-widest">
              {data?.constructorName ?? team.name} · <CountryFlag code={driver.countryCode} className="w-5" /> {driver.nationality}
            </p>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[
            { label: 'Championship', value: data?.position ? `P${data.position}` : '—', sub: data?.points != null ? `${data.points} pts` : '' },
            { label: 'Season Wins', value: String(wins), sub: `${podiums} podiums` },
            { label: 'DNFs', value: String(dnfs), sub: `${races.length} races` },
            { label: 'Career Wins', value: data?.careerWins != null ? String(data.careerWins) : '—', sub: data?.careerPoles != null ? `${data.careerPoles} poles` : 'all-time' },
          ].map(({ label, value, sub }) => (
            <div key={label} className="glass min-w-0 rounded-xl p-3 sm:p-5 border-t-2" style={{ borderTopColor: accentColour }}>
              <div className="text-xs uppercase tracking-normal sm:tracking-wider text-ink-muted mb-1 wrap-anywhere">{label}</div>
              <div className="text-3xl font-bold" style={{ color: teamText(accentColour) }}>{value}</div>
              <div className="text-xs text-ink-muted mt-0.5">{sub}</div>
            </div>
          ))}
        </div>

        {/* Points progression chart */}
        {cumulative.length > 0 && (
          <div className="glass rounded-2xl p-6 md:p-8 border-t-2 border-t-accent">
            <div className="text-xs uppercase tracking-widest text-ink-muted mb-6">
              Points Progression · {season}
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={cumulative} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <XAxis dataKey="gp" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: 'var(--text-muted)' }}
                  itemStyle={{ color: teamText(accentColour) }}
                  formatter={(v) => [`${v} pts`, 'Cumulative']}
                />
                <Line type="monotone" dataKey="pts" stroke={accentColour} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: accentColour }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Full race results */}
        <div className="glass rounded-2xl overflow-hidden border-t-2 border-t-accent">
          <div className="px-7 py-5 border-b border-white/[0.06]">
            <div className="text-xs uppercase tracking-widest text-ink-muted">
              {season} Race Results · {races.length} Rounds
            </div>
          </div>
          {isLoading ? (
            <div className="divide-y divide-white/[0.04]">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="px-7 py-4 animate-pulse">
                  <div className="h-4 bg-white/5 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {races.map((r, i) => {
                const cum = cumulative[i]
                const isWin = r.pos === 1
                const isPodium = r.pos !== null && r.pos <= 3
                return (
                  <div key={r.round} className={`flex items-center gap-4 px-7 py-3.5 ${isWin ? 'bg-yellow-500/[0.05]' : ''}`}>
                    <span className="text-xs text-ink-muted w-6 text-right tabular-nums">{r.round}</span>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-white">{r.gp}</span>
                    </div>
                    <div
                      className="text-base font-bold tabular-nums w-12 text-right"
                      style={{ color: posColour(r.pos) }}
                    >
                      {r.dnf ? (r.statusLabel ?? 'NC') : r.pos !== null ? `P${r.pos}` : '—'}
                    </div>
                    <div className="text-sm tabular-nums text-ink-muted w-16 text-right">
                      {r.pts !== null ? `+${r.pts}` : '—'}
                    </div>
                    <div className="text-xs text-ink-muted tabular-nums w-16 text-right hidden sm:block">
                      {cum?.pts} pts
                    </div>
                    {isWin && <span className="text-xs text-brand font-bold">WIN</span>}
                    {!isWin && isPodium && <span className="text-xs text-brand font-bold">PDM</span>}
                    {!isWin && !isPodium && <span className="w-9" />}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default function DriverDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <DriverDetailContent />
    </Suspense>
  )
}
