'use client'

import { usePitWallStore } from '@/lib/store'
import { constructorColour, isProfileDriver } from '@/lib/teams'
import type { JolpicaQualifyingResult, JolpicaRace } from '@/types/jolpica'

const TIME_COLUMNS = [
  { key: 'time', label: 'Time' }, { key: 'Q1', label: 'Q1' }, { key: 'Q2', label: 'Q2' }, { key: 'Q3', label: 'Q3' },
] as const

export default function QualifyingClassification({ race, results }: { race: JolpicaRace; results: JolpicaQualifyingResult[] }) {
  const driverCode = usePitWallStore(state => state.driverCode)
  const columns = TIME_COLUMNS.filter(column => results.some(result => result[column.key]))
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={`${race.raceName} qualifying classification`}>
      <table className={`w-full text-sm text-left ${columns.length > 1 ? 'min-w-[560px]' : 'min-w-[320px]'}`}>
        <caption className="sr-only">{race.season} {race.raceName} qualifying classification</caption>
        <thead className="bg-white/5 text-ink-muted"><tr><th scope="col" className="p-3">Pos</th><th scope="col" className="p-3">Driver / team</th>{columns.map(column => <th key={column.key} scope="col" className="p-3 text-right">{column.label}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/10">
          {results.map(result => {
            const mine = isProfileDriver(result.Driver, driverCode)
            const key = `${result.Driver.driverId}:${result.Constructor.constructorId}:${result.position}:${result.number ?? ''}`
            return <tr key={key} className={mine ? 'bg-accent/10' : undefined}>
              <td className="p-3 font-bold tabular-nums text-ink-secondary">{result.positionText ?? result.position}</td>
              <th scope="row" className="p-3 font-normal"><div className="flex items-center gap-2"><span className="w-1 h-8 rounded-full flex-none" style={{ backgroundColor: constructorColour(result.Constructor.constructorId) }} /><div><p className={`font-semibold ${mine ? 'text-accent' : 'text-white'}`}>{result.Driver.givenName} {result.Driver.familyName}{mine && <span className="sr-only"> (your driver)</span>}</p><p className="text-xs text-ink-muted">{result.Constructor.name}</p></div></div></th>
              {columns.map(column => <td key={column.key} className="p-3 text-right tabular-nums whitespace-nowrap">{result[column.key] || '—'}</td>)}
            </tr>
          })}
        </tbody>
      </table>
      {columns.length === 0 && <p className="text-xs text-ink-muted p-3">Only qualifying positions are available for this race.</p>}
    </div>
  )
}
