'use client'

import CountryFlag from '@/components/ui/CountryFlag'
import { CircuitPhotoCredit, CircuitPhotoImage } from '@/components/ui/CircuitPhoto'
import { countryFlagCode } from '@/lib/country-flags'
import { circuitPhoto } from '@/lib/circuit-photos'
import RaceClassification from '@/components/dashboard/last-race/RaceClassification'
import QualifyingClassification from '@/components/dashboard/overview/QualifyingClassification'
import type { JolpicaRaceResult, JolpicaQualifyingResult, JolpicaResult } from '@/types/jolpica'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { Suspense } from 'react'
import useSWR from 'swr'
import { ArrowLeft } from 'lucide-react'
import { constructorColour } from '@/lib/teams'
import { fetchJson } from '@/lib/api-client'

interface RaceData {
  race: JolpicaRaceResult | null
  qualifying: JolpicaQualifyingResult[]
  sprint: JolpicaResult[]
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
  const results = race?.Results ?? []
  const qualifying = data?.qualifying ?? []
  const sprint = data?.sprint ?? []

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

            {[
              { label: 'Race', count: results.length, table: <RaceClassification race={race} /> },
              { label: 'Sprint', count: sprint.length, table: <RaceClassification race={{ ...race, Results: sprint }} sessionLabel="Sprint" /> },
              { label: 'Qualifying', count: qualifying.length, table: <QualifyingClassification race={race} results={qualifying} /> },
            ].map(({ label, count, table }) => count > 0 && (
              <section key={label} className="glass mx-auto max-w-[46rem] rounded-2xl border-t-2 border-t-accent p-3">
                <h2 className="mb-4 flex flex-wrap items-baseline justify-between gap-2 font-semibold">
                  {label} classification
                  <span className="text-xs font-normal text-ink-muted">{count} {count === 1 ? 'entry' : 'entries'}</span>
                </h2>
                {table}
              </section>
            ))}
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
