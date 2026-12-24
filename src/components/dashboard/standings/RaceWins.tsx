import { constructorColour } from '@/lib/teams'
import type { JolpicaConstructorStanding, JolpicaDriverStanding } from '@/types/jolpica'

export default function RaceWins({ season, constructors, drivers }: {
  season: number
  constructors: JolpicaConstructorStanding[]
  drivers: JolpicaDriverStanding[]
}) {
  const beforeConstructors = season < 1958
  const entries = beforeConstructors
    ? drivers.filter(driver => Number(driver.wins) > 0).map(driver => ({
      id: driver.Driver.driverId,
      name: `${driver.Driver.givenName} ${driver.Driver.familyName}`,
      colour: constructorColour(driver.Constructors.at(-1)?.constructorId),
      wins: Number(driver.wins),
    }))
    : constructors.map(team => ({
      id: team.Constructor.constructorId,
      name: team.Constructor.name,
      colour: constructorColour(team.Constructor.constructorId),
      wins: Number(team.wins),
    }))

  if (!entries.length) return null
  entries.sort((a, b) => b.wins - a.wins)
  const mostWins = entries[0].wins

  return (
    <section className="glass rounded-2xl overflow-hidden border-t-2 border-t-accent" aria-labelledby="race-wins-title">
      <div className="px-4 sm:px-6 py-4 border-b border-border">
        <h2 id="race-wins-title" className="text-base font-bold tracking-wider uppercase text-ink-secondary">
          Grand Prix wins by {beforeConstructors ? 'driver' : 'constructor'}
        </h2>
        <p className="mt-1 text-xs text-ink-muted">{season} · Published championship win totals</p>
      </div>
      <ul className="px-4 sm:px-6 py-4 space-y-3">
        {entries.map(entry => (
          <li key={entry.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2ch] gap-3 items-center text-sm">
            <span className="text-ink-secondary break-words">{entry.name}</span>
            <div className="h-2 rounded-full bg-surface-raised overflow-hidden" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${mostWins > 0 ? entry.wins / mostWins * 100 : 0}%`, backgroundColor: entry.colour }} />
            </div>
            <span className="tabular-nums font-bold text-right text-white">{entry.wins}<span className="sr-only"> {entry.wins === 1 ? 'win' : 'wins'}</span></span>
          </li>
        ))}
      </ul>
    </section>
  )
}
