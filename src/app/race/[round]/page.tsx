'use client'

import CountryFlag from '@/components/ui/CountryFlag'
import { CircuitPhotoCredit, CircuitPhotoImage } from '@/components/ui/CircuitPhoto'
import { countryFlagCode } from '@/lib/country-flags'
import { circuitPhoto } from '@/lib/circuit-photos'
import { teamText } from '@/lib/theme'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { Suspense } from 'react'
import useSWR from 'swr'
import { ArrowLeft } from 'lucide-react'
import { constructorColour } from '@/lib/teams'
import { fetchJson } from '@/lib/api-client'

interface RaceResult {
  position: string
  positionText: string
  number: string
  points: string
  Driver: { driverId: string; code: string; givenName: string; familyName: string }
  Constructor: { constructorId: string; name: string }
  laps: string
  status: string
  Time?: { millis: string; time: string }
  FastestLap?: { rank: string; lap: string; Time: { time: string }; AverageSpeed?: { speed: string } }
}

interface QualifyingResult {
  position: string
  Driver: { driverId: string; code: string; givenName: string; familyName: string }
  Constructor: { constructorId: string; name: string }
  Q1?: string
  Q2?: string
  Q3?: string
}

interface RaceData {
  season: number
  round: string
  race: {
    raceName: string
    date: string
    time?: string
    Circuit: { circuitId: string; circuitName: string; Location: { locality: string; country: string } }
    Results: RaceResult[]
  } | null
  qualifying: QualifyingResult[]
  sprint: RaceResult[]
}

function RaceDetailContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const round = params.round as string
  const season = searchParams.get('season') ?? '2026'

  const { data, isLoading } = useSWR(
    `/api/race/${round}?season=${season}`,
    fetchJson<RaceData>,
    { refreshInterval: 0 }
  )

  const race = data?.race
  const photo = circuitPhoto(race?.Circuit.circuitId)
  const results: RaceResult[] = race?.Results ?? []
  const qualifying: QualifyingResult[] = data?.qualifying ?? []
  const sprint: RaceResult[] = data?.sprint ?? []

  const winner = results[0]
  const fastestLap = results.find(r => r.FastestLap?.rank === '1')
  const winnerColour = winner ? constructorColour(winner.Constructor.constructorId) : '#E30118'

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
        <span className="text-ink-muted text-sm">Round {round} · {season}</span>
      </header>

      <main className="max-w-[80rem] mx-auto px-[clamp(1rem,5vw,5rem)] py-10 space-y-10">
        {isLoading && (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass rounded-2xl h-40 animate-pulse" />
            ))}
          </div>
        )}

        {!isLoading && !race && (
          <div className="flex items-center justify-center h-64 text-ink-muted">
            Race data not available.
          </div>
        )}

        {race && (
          <>
            {/* Race header */}
            <div
              className={`rounded-2xl p-6 sm:p-8 md:p-12 border-t-2 ${photo ? 'weekend-photo photo-ink relative flex min-h-72 flex-col justify-end overflow-hidden sm:min-h-[25rem]' : 'glass'}`}
              style={{ borderTopColor: winnerColour, boxShadow: `0 0 50px ${winnerColour}1a` }}
            >
              {photo && <CircuitPhotoImage photo={photo} eager />}
              <div className="flex flex-col md:flex-row md:items-end gap-4">
                <CountryFlag code={countryFlagCode(race.Circuit.Location.country)} label={race.Circuit.Location.country} className="w-14 sm:w-20" />
                <div>
                  <div className="text-xs uppercase tracking-widest text-ink-muted mb-1">
                    Round {round} · {season}
                  </div>
                  <h1 className="text-4xl md:text-6xl font-bold leading-none text-white">
                    {race.raceName.replace(' Grand Prix', '')}
                    <span className="text-ink-muted"> Grand Prix</span>
                  </h1>
                  <p className="mt-3 text-sm text-ink-muted">
                    {race.Circuit.circuitName} · {race.Circuit.Location.locality}, {race.Circuit.Location.country}
                  </p>
                  <p className="text-sm text-ink-muted mt-1">
                    {new Date(race.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>
              {photo && <div className="mt-4"><CircuitPhotoCredit photo={photo} /></div>}
            </div>

            {/* Winner highlight + fastest lap */}
            {winner && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div
                  className="glass rounded-2xl p-7 border-t-2"
                  style={{ borderTopColor: winnerColour, boxShadow: `0 0 30px ${winnerColour}18` }}
                >
                  <div className="text-xs uppercase tracking-widest text-ink-muted mb-3">Race Winner</div>
                  <div className="text-4xl font-bold" style={{ color: winnerColour }}>
                    {winner.Driver.givenName[0]}. {winner.Driver.familyName}
                  </div>
                  <div className="text-sm text-ink-muted mt-1">{winner.Constructor.name}</div>
                  <div className="text-sm text-ink-muted mt-1 tabular-nums">
                    {winner.Time?.time ?? winner.status} · {winner.laps} laps
                  </div>
                  {/* P2 P3 inline */}
                  <div className="flex gap-3 mt-4">
                    {results.slice(1, 3).map((r, i) => {
                      const col = constructorColour(r.Constructor.constructorId)
                      return (
                        <div key={r.Driver.code} className="rounded-lg px-3 py-2 bg-white/[0.04] border" style={{ borderColor: `${col}33` }}>
                          <div className="text-[10px] text-ink-muted uppercase tracking-wider mb-0.5">P{i + 2}</div>
                          <div className="text-sm font-bold" style={{ color: col }}>{r.Driver.code}</div>
                          <div className="text-[10px] text-ink-muted">{r.Constructor.name}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {fastestLap && (
                  <div className="glass rounded-2xl p-7 border-t-2 border-t-accent">
                    <div className="text-xs uppercase tracking-widest text-ink-muted mb-3">Fastest Lap</div>
                    <div className="text-4xl font-bold text-accent tabular-nums">
                      {fastestLap.FastestLap?.Time.time}
                    </div>
                    <div className="text-sm text-ink-muted mt-1">
                      {fastestLap.Driver.givenName} {fastestLap.Driver.familyName}
                    </div>
                    <div className="text-xs text-ink-muted mt-1 tabular-nums">
                      Lap {fastestLap.FastestLap?.lap}
                      {fastestLap.FastestLap?.AverageSpeed && ` · ${fastestLap.FastestLap.AverageSpeed.speed} km/h avg`}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Full race classification */}
            {results.length > 0 && (
              <div className="glass rounded-2xl overflow-hidden border-t-2 border-t-accent">
                <div className="px-7 py-5 border-b border-white/[0.06]">
                  <div className="text-xs uppercase tracking-widest text-ink-muted">
                    Race Classification · {results.length} Drivers
                  </div>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {results.map(r => {
                    const colour = constructorColour(r.Constructor.constructorId)
                    return (
                      <div key={r.Driver.driverId} className="flex items-center gap-4 px-7 py-3">
                        <span className="w-7 text-right text-sm font-bold tabular-nums text-ink-muted">{r.positionText}</span>
                        <div className="w-1 h-7 rounded-full flex-none" style={{ background: colour }} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-white">
                            {r.Driver.givenName[0]}. {r.Driver.familyName}
                          </div>
                          <div className="text-xs text-ink-muted">{r.Constructor.name}</div>
                        </div>
                        <div className="text-sm tabular-nums text-ink-muted hidden sm:block">{r.Time?.time ?? r.status}</div>
                        <div className="text-sm font-bold tabular-nums" style={{ color: teamText(colour) }}>{r.points} pts</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Sprint results */}
            {sprint.length > 0 && (
              <div className="glass rounded-2xl overflow-hidden border-t-2 border-t-accent">
                <div className="px-7 py-5 border-b border-white/[0.06]">
                  <div className="text-xs uppercase tracking-widest text-ink-muted">Sprint Race</div>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {sprint.slice(0, 10).map(r => {
                    const colour = constructorColour(r.Constructor.constructorId)
                    return (
                      <div key={r.Driver.driverId} className="flex items-center gap-4 px-7 py-3">
                        <span className="w-7 text-right text-sm font-bold tabular-nums text-ink-muted">{r.positionText}</span>
                        <div className="w-1 h-7 rounded-full flex-none" style={{ background: colour }} />
                        <div className="flex-1 text-sm font-bold text-white">
                          {r.Driver.givenName[0]}. {r.Driver.familyName}
                        </div>
                        <div className="text-sm tabular-nums text-ink-muted">{r.Time?.time ?? r.status}</div>
                        <div className="text-sm font-bold tabular-nums" style={{ color: teamText(colour) }}>{r.points} pts</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Qualifying */}
            {qualifying.length > 0 && (
              <div className="glass rounded-2xl overflow-hidden border-t-2 border-t-accent">
                <div className="px-7 py-5 border-b border-white/[0.06]">
                  <div className="text-xs uppercase tracking-widest text-ink-muted">Qualifying</div>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {qualifying.map(r => {
                    const colour = constructorColour(r.Constructor.constructorId)
                    const best = r.Q3 ?? r.Q2 ?? r.Q1 ?? '—'
                    return (
                      <div key={r.Driver.driverId} className="flex items-center gap-4 px-7 py-3">
                        <span className="w-7 text-right text-sm font-bold tabular-nums text-ink-muted">{r.position}</span>
                        <div className="w-1 h-7 rounded-full flex-none" style={{ background: colour }} />
                        <div className="flex-1 text-sm font-bold text-white">
                          {r.Driver.givenName[0]}. {r.Driver.familyName}
                        </div>
                        <div className="text-xs text-ink-muted hidden md:block">{r.Constructor.name}</div>
                        <div className="text-sm tabular-nums font-bold" style={{ color: teamText(colour) }}>{best}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default function RaceDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <RaceDetailContent />
    </Suspense>
  )
}
