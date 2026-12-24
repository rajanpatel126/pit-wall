'use client'

import { teamText } from '@/lib/theme'
import useSWR from 'swr'
import Link from 'next/link'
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
      className="glass rounded-lg px-4 py-3 border-t-2"
      style={{ borderTopColor: accentColour }}
    >
      <div className="text-xs uppercase tracking-[0.2em] text-ink-muted font-cb mb-1.5">
        {label}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span
          className="text-3xl md:text-4xl leading-none font-kind"
          style={{ color: teamText(accentColour) }}
        >
          {value}
        </span>
        <span className="text-[11px] text-ink-muted font-cb">{sub}</span>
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
            <span className="text-sm tracking-widest uppercase text-ink-muted font-cb">
              Your Driver
            </span>
          </div>
          <span className="text-xs tracking-[0.2em] uppercase text-ink-muted font-cb">
            {season} season + career numbers
          </span>
        </div>
      </RevealItem>

      {/* Spotlight card */}
      <RevealItem
        className="glass rounded-2xl p-8 md:p-10 border-t-2 border-t-accent relative"
        style={{ boxShadow: `0 0 50px ${accentColour}1f` }}
      >
        <Link
          href={`/driver/${driverCode}?season=${selectedSeason}`}
          className="absolute top-5 right-5 text-xs text-ink-muted hover:text-accent transition-colors underline underline-offset-4"
        >
          Full season →
        </Link>
        <div className="flex flex-col xl:flex-row gap-8">
          {/* ── Left: identity + form ── */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-5">
              {/* Big car number */}
              <span
                className="font-kind leading-none flex-none"
                style={{
                  color: teamText(accentColour),
                  fontSize: 'clamp(4rem, 10vw, 7rem)',
                  textShadow: `0 0 50px ${accentColour}44`,
                }}
              >
                {number ?? '—'}
              </span>

              <div className="min-w-0">
                {/* Code badge */}
                <span
                  className="inline-block px-2 py-0.5 rounded text-[11px] font-bold tracking-widest font-cb mb-2"
                  style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
                >
                  {driver.code}
                </span>

                {/* Name */}
                <h2 className="text-4xl md:text-5xl font-bold text-white leading-[0.95]">
                  {driver.firstName}{' '}
                  <em className="not-italic font-script" style={{ color: teamText(accentColour) }}>
                    {driver.lastName}
                  </em>
                </h2>

                {/* Team · nationality */}
                <p className="mt-2 text-xs tracking-[0.2em] uppercase text-ink-muted font-cb">
                  {teamName ? `${teamName} · ` : ''}{driver.flag} {driver.nationality}
                </p>
              </div>
            </div>

            {/* Recent form */}
            <div className="mt-7">
              <div className="text-xs tracking-[0.2em] uppercase text-ink-muted font-cb mb-2.5">
                Recent form · {season}
              </div>
              {form.length > 0 ? (
                <div className="flex gap-2 flex-wrap">
                  {form.map((f, i) => {
                    const isLatest = i === form.length - 1
                    return (
                      <div
                        key={f.round}
                        className="rounded-lg px-3 py-2 min-w-[78px] text-center border-t-2"
                        style={{
                          background: isLatest ? `${accentColour}1c` : 'var(--base)',
                          borderTopColor: isLatest ? accentColour : 'var(--border)',
                        }}
                      >
                        <div
                          className="text-lg font-bold font-kind leading-none"
                          style={{ color: f.dnf ? 'var(--brand)' : 'var(--text-primary)' }}
                        >
                          {f.dnf ? f.statusLabel ?? 'NC' : `P${f.pos}`}
                        </div>
                        <div className="text-[9px] uppercase tracking-wider text-ink-muted font-cb mt-1 leading-tight">
                          {f.gp}
                        </div>
                        <div className="text-[10px] text-ink-muted font-cb mt-0.5 tnum">
                          {f.pts ?? '—'} pts
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-xs text-ink-muted font-cb py-3">
                  {error || data?.rounds === null ? 'Driver statistics temporarily unavailable.' : `No race results for this driver in ${season}.`}
                </div>
              )}
            </div>

          </div>

          {/* ── Right: stat grid ── */}
          <div className="grid grid-cols-2 gap-3 content-start xl:w-[22rem] flex-none">
            <StatCell label="Standing" value={standing} sub={standingSub} accentColour={accentColour} />
            <StatCell label="Season Wins" value={seasonWins} sub={roundsSub} accentColour={accentColour} />
            {data?.careerWins != null ? <StatCell label="Career Wins" value={careerWins} sub="all-time" accentColour={accentColour} /> : <StatCell label={`${season} Points`} value={data?.points != null ? String(data.points) : dash} sub="championship" accentColour={accentColour} />}
            {data?.careerPoles != null ? <StatCell label="Career Poles" value={careerPoles} sub="all-time" accentColour={accentColour} /> : <StatCell label={`${season} Races`} value={data?.rounds != null ? String(data.rounds) : dash} sub="entered" accentColour={accentColour} />}
          </div>
        </div>
      </RevealItem>
    </Reveal>
  )
}
