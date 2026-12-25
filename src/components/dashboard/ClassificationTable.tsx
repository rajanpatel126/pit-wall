'use client'

import { usePitWallStore } from '@/lib/store'
import { constructorColour, isProfileDriver } from '@/lib/teams'
import type { JolpicaQualifyingResult, JolpicaRace, JolpicaResult } from '@/types/jolpica'

interface Column<T> {
  label: string
  value: (result: T) => string | null | undefined
  alignLeft?: boolean
}

interface Props<T> {
  race: JolpicaRace
  sessionLabel: string
  results: T[]
  columns: Column<T>[]
  points?: (result: T) => string | null
  fitSummary?: boolean
}

export default function ClassificationTable<T extends JolpicaResult | JolpicaQualifyingResult>({
  race, sessionLabel, results, columns, points, fitSummary,
}: Props<T>) {
  const driverCode = usePitWallStore(state => state.driverCode)
  const label = `${race.raceName} ${sessionLabel.toLowerCase()} classification`
  return (
    <div className={`@container mx-auto w-full max-w-[44rem] ${fitSummary ? 'lg:min-h-0 lg:flex-1' : ''}`}>
      <div role="region" tabIndex={0} aria-label={label}
        className={`max-h-[min(65svh,42rem)] overflow-auto rounded-xl bg-surface focus-visible:outline-2 focus-visible:outline-accent ${fitSummary ? 'lg:h-full lg:max-h-none' : ''}`}>
        <table className="w-full table-fixed text-left text-sm tabular-nums">
          <caption className="sr-only">{race.season} {label}, {results.length} {results.length === 1 ? 'entry' : 'entries'}</caption>
          <thead className="sticky top-0 z-10 bg-surface-raised text-xs text-ink-secondary">
            <tr>
              <th scope="col" className="w-12 px-2 py-2 text-center">Pos</th>
              <th scope="col" className="px-2 py-2">Driver / team</th>
              {columns.map(column => (
                <th key={column.label} scope="col" className={`hidden px-2 py-2 @[640px]:table-cell ${column.alignLeft ? 'w-44 text-left' : points ? 'w-16 text-center' : 'w-24 text-right'}`}>
                  {column.label}
                </th>
              ))}
              {points && <th scope="col" className="w-14 px-3 py-2 text-right">Pts</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {results.map(result => {
              const mine = isProfileDriver(result.Driver, driverCode)
              const key = `${result.Driver.driverId}:${result.Constructor.constructorId}:${result.position}:${result.number ?? ''}`
              const position = result.positionText || result.position || '—'
              return (
                <tr key={key} className={mine ? 'bg-accent/10' : 'hover:bg-surface-raised'}>
                  <td className="px-2 py-2 text-center align-top font-semibold text-ink-secondary @[640px]:align-middle">
                    <span className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-md px-1 ${position === '1' ? 'bg-accent text-accent-foreground' : ''}`}>
                      {position}
                    </span>
                  </td>
                  <th scope="row" className="px-2 py-2 font-normal">
                    <div className="flex gap-2">
                      <span className="w-1 shrink-0 rounded-full" style={{ backgroundColor: constructorColour(result.Constructor.constructorId) }} />
                      <div className="min-w-0 wrap-anywhere">
                        <p className={`font-semibold leading-tight ${mine ? 'text-accent' : ''}`}>
                          {result.Driver.givenName} {result.Driver.familyName}
                          {mine && <span className="sr-only"> (your driver)</span>}
                        </p>
                        <p className="text-xs text-ink-muted">{result.Constructor.name}</p>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-secondary @[640px]:hidden">
                          {columns.map(column => (
                            <span key={column.label} className={column.alignLeft ? 'basis-full font-medium' : 'whitespace-nowrap'}>
                              <span className={column.alignLeft ? 'sr-only' : 'text-ink-muted'}>{column.label} </span>
                              {column.value(result) || '—'}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </th>
                  {columns.map(column => (
                    <td key={column.label} className={`hidden px-2 py-2 text-ink-secondary wrap-anywhere @[640px]:table-cell ${column.alignLeft ? 'text-left' : points ? 'text-center' : 'text-right'}`}>
                      {column.value(result) || '—'}
                    </td>
                  ))}
                  {points && (
                    <td className="px-3 py-2 text-right align-top font-semibold @[640px]:align-middle">
                      {points(result) || <span className="text-ink-muted" title="Points not reported">—</span>}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
