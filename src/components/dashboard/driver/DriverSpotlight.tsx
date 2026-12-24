'use client'

import CountryFlag from '@/components/ui/CountryFlag'
import { teamText } from '@/lib/theme'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { usePitWallStore } from '@/lib/store'
import { DRIVERS, TEAMS, driverNumberForSeason } from '@/lib/teams'
import { Reveal, RevealItem } from '@/components/motion/reveal'

import { fetchJson } from '@/lib/api-client'
import { useStatisticsSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'

interface DriverStats { position: number | null; points: number | null; seasonWins: number | null; rounds: number | null; careerWins: number | null; careerPoles: number | null; raceNumber?: string | null; constructorName?: string | null; form: { round: string; gp: string; pos: number | null; dnf: boolean; statusLabel?: string | null; pts: number | null }[] }

function StatCell({
  label,
  value,
  sub,
  accentColour,
}: {
  label: string
  value: string
  sub: string
  accentColour: string
}) {
  return (
    <div
      className="min-w-0 rounded-xl bg-canvas px-3 py-3 sm:px-4 border-t-2"
      style={{ borderTopColor: accentColour }}
    >
      <div className="text-xs uppercase tracking-wider text-ink-muted mb-1.5">
        {label}
      </div>
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span
          className="text-2xl sm:text-3xl leading-none font-semibold tabular-nums"
          style={{ color: teamText(accentColour) }}
        >
          {value}
        </span>
        <span className="text-xs text-ink-muted">{sub}</span>
      </div>
    </div>
  )
}

export default function DriverSpotlight() {
  const { season, selectedSeason } = useStatisticsSeason()
  const { driverCode, teamId, accentColour } = usePitWallStore()
  const driver = DRIVERS.find(d => d.code === driverCode)
  const team = TEAMS[teamId]

  const { data, error } = useSWR(
    driverCode ? seasonUrl(`/api/driver?code=${encodeURIComponent(driverCode)}`, season) : null,
    fetchJson<DriverStats>,
    { refreshInterval: 600000 }
  )

  if (!driver || !team) return null

  const dash = '—'
  const standing = data?.position ? `P${data.position}` : dash
  const standingSub = data?.points != null ? `${data.points} pts` : ''
  const seasonWins = data?.seasonWins != null ? `${data.seasonWins}` : dash
  const roundsSub = data?.rounds ? `${data.rounds} ${data.rounds === 1 ? 'round' : 'rounds'}` : ''
  const careerWins = data?.careerWins != null ? `${data.careerWins}` : dash
  const careerPoles = data?.careerPoles != null ? `${data.careerPoles}` : dash
  const form = data?.form ?? []
  const number = driverNumberForSeason(driver, selectedSeason) ?? (selectedSeason === season ? data?.raceNumber : null)
  const teamName = selectedSeason === season ? data?.constructorName : team.name

  return (
    <Reveal className="space-y-5">
      {/* Section label */}
      <RevealItem>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-accent" />
            <span className="text-sm tracking-widest uppercase text-ink-muted">
              Your Driver
            </span>
          </div>
          <span className="text-xs tracking-[0.2em] uppercase text-ink-muted">
            {season} season + career numbers
          </span>
        </div>
      </RevealItem>

      {/* Spotlight card */}
      <RevealItem
        className="glass rounded-2xl p-4 sm:p-6 border-t-2 border-t-accent"
        style={{ boxShadow: `0 0 50px ${accentColour}1f` }}
      >
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-6">
          {/* ── Left: identity + form ── */}
          <div className="flex min-w-0 flex-col justify-between">
            <div className="flex items-center gap-3 sm:gap-5">
              {/* Big car number */}
              <span
                className="leading-none flex-none"
                style={{
                  color: teamText(accentColour),
                  fontSize: 'clamp(3rem, 8vw, 5.5rem)',
                  textShadow: `0 0 50px ${accentColour}44`,
                }}
              >
                {number ?? '—'}
              </span>

              <div className="min-w-0">
                {/* Code badge */}
                <span
                  className="inline-block px-2 py-0.5 rounded text-[11px] font-bold tracking-widest mb-2"
                  style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
                >
                  {driver.code}
                </span>

                {/* Name */}
                <h2 className="text-2xl sm:text-4xl font-bold leading-tight wrap-anywhere">
                  {driver.firstName}{' '}
                  <em className="not-italic" style={{ color: teamText(accentColour) }}>
                    {driver.lastName}
                  </em>
                </h2>

                {/* Team · nationality */}
                <p className="mt-1 text-xs tracking-wider uppercase text-ink-muted">
                  {teamName ? `${teamName} · ` : ''}<CountryFlag code={driver.countryCode} className="w-5" /> {driver.nationality}
                </p>
              </div>
            </div>

            {/* Recent form */}
            <div className="mt-5">
              <div className="text-xs tracking-[0.2em] uppercase text-ink-muted mb-2.5">
                Recent form · {season}
              </div>
              {form.length > 0 ? (
                <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                  {form.map((f, i) => {
                    const isLatest = i === form.length - 1
                    return (
                      <div
                        key={f.round}
                        className="min-w-0 flex-[1_1_28%] rounded-lg px-1 py-2.5 text-center border-t-2 sm:flex-1"
                        style={{
                          background: isLatest ? `${accentColour}1c` : 'var(--base)',
                          borderTopColor: isLatest ? accentColour : 'var(--border)',
                        }}
                      >
                        <div
                          className="text-lg font-bold leading-none"
                          style={{ color: f.dnf ? 'var(--brand)' : 'var(--text-primary)' }}
                        >
                          {f.dnf ? f.statusLabel ?? 'NC' : `P${f.pos}`}
                        </div>
                        <div className="text-[11px] text-ink-muted mt-1 leading-tight wrap-anywhere">
                          {f.gp}
                        </div>
                        <div className="text-xs text-ink-muted mt-1 tnum">
                          {f.pts ?? '—'} pts
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-xs text-ink-muted py-3">
                  {error || data?.rounds === null ? 'Driver statistics temporarily unavailable.' : `No race results for this driver in ${season}.`}
                </div>
              )}
            </div>

          </div>

          {/* ── Right: stat grid ── */}
          <div className="grid grid-cols-2 gap-3 content-start min-w-0">
            <StatCell label="Standing" value={standing} sub={standingSub} accentColour={accentColour} />
            <StatCell label="Season Wins" value={seasonWins} sub={roundsSub} accentColour={accentColour} />
            {data?.careerWins != null ? <StatCell label="Career Wins" value={careerWins} sub="all-time" accentColour={accentColour} /> : <StatCell label={`${season} Points`} value={data?.points != null ? String(data.points) : dash} sub="championship" accentColour={accentColour} />}
            {data?.careerPoles != null ? <StatCell label="Career Poles" value={careerPoles} sub="all-time" accentColour={accentColour} /> : <StatCell label={`${season} Races`} value={data?.rounds != null ? String(data.rounds) : dash} sub="entered" accentColour={accentColour} />}
            <Link href={`/driver/${driverCode}?season=${season}`} className="dashboard-link col-span-2 justify-between border-t border-border pt-2">
              Full season <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </RevealItem>
    </Reveal>
  )
}
