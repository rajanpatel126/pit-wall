'use client'

import { usePitWallStore } from '@/lib/store'
import { constructorColour, isProfileDriver } from '@/lib/teams'
import type { JolpicaRaceResult } from '@/types/jolpica'

export default function RaceClassification({ race, sessionLabel = 'Race' }: { race: JolpicaRaceResult; sessionLabel?: string }) {
  const { driverCode } = usePitWallStore()
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`${race.raceName} ${sessionLabel.toLowerCase()} classification`}>
      <table className="min-w-[610px] w-full text-sm text-left">
        <caption className="sr-only">{race.season} {race.raceName} {sessionLabel.toLowerCase()} official classification</caption>
        <thead className="bg-white/5 text-ink-muted">
          <tr><th scope="col" className="p-3">Pos</th><th scope="col" className="p-3">Driver / team</th><th scope="col" className="p-3 text-right">Grid</th><th scope="col" className="p-3 text-right">Laps</th><th scope="col" className="p-3">Time / status</th><th scope="col" className="p-3 text-right">Pts</th></tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {race.Results.map(result => {
            const mine = isProfileDriver(result.Driver, driverCode)
            const grid = Number(result.grid) > 0 ? result.grid : '—'
            const key = `${result.Driver.driverId}:${result.Constructor.constructorId}:${result.position}:${result.number}`
            return (
              <tr key={key} className={mine ? 'bg-accent/10' : undefined}>
                <td className="p-3 font-bold tabular-nums text-ink-secondary">{result.positionText || '—'}</td>
                <th scope="row" className="p-3 font-normal">
                  <div className="flex items-center gap-2"><span className="w-1 h-8 rounded-full flex-none" style={{ backgroundColor: constructorColour(result.Constructor.constructorId) }} /><div><p className={`font-semibold ${mine ? 'text-accent' : 'text-white'}`}>{result.Driver.givenName} {result.Driver.familyName}{mine && <span className="sr-only"> (your driver)</span>}</p><p className="text-xs text-ink-muted">{result.Constructor.name}</p></div></div>
                </th>
                <td className="p-3 text-right tabular-nums">{grid}</td>
                <td className="p-3 text-right tabular-nums">{result.laps || '—'}</td>
                <td className="p-3 text-ink-secondary tabular-nums">{result.Time?.time ?? (result.status || '—')}</td>
                <td className="p-3 text-right font-semibold tabular-nums">{result.points ?? '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
