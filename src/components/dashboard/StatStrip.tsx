'use client'

import { ArrowUpRight } from 'lucide-react'
import useSWR from 'swr'
import { usePitWallStore } from '@/lib/store'
import { DRIVERS, isProfileDriver } from '@/lib/teams'

import { fetchJson } from '@/lib/api-client'
import { useStatisticsSeason } from '@/lib/use-season'
import { seasonUrl } from '@/lib/season'
import type { StandingsResponse } from '@/types/jolpica'
import type { LastRaceResponse } from '@/types/openf1'

function StatBlock({
  label,
  value,
  sub,
  accent,
  href,
}: {
  label: string
  value: string
  sub: string
  accent?: boolean
  href: string
}) {
  return (
    <a href={href} className="group glass min-w-0 rounded-xl px-3 py-3 transition-colors hover:bg-surface-raised sm:px-4 sm:py-4">
      <div className="mb-2 flex items-start justify-between gap-1 text-xs font-medium text-ink-muted">
        {label}
        <ArrowUpRight size={13} className="shrink-0 group-hover:text-brand" aria-hidden="true" />
      </div>
      <div className={`text-lg font-bold leading-tight tracking-tight tnum sm:text-2xl ${accent ? 'text-accent' : 'text-white'}`}>
        {value}
      </div>
      <div className="mt-1 text-xs text-ink-muted">
        {sub}
      </div>
    </a>
  )
}

export default function StatStrip() {
  const { season, upcoming } = useStatisticsSeason()
  const { driverCode } = usePitWallStore()
  const { data: standings } = useSWR(seasonUrl('/api/standings', season), fetchJson<StandingsResponse>, { refreshInterval: 600000 })
  const { data: lastRace } = useSWR(seasonUrl('/api/last-race', season), fetchJson<LastRaceResponse>, { refreshInterval: 600000 })

  const leader = standings?.drivers?.[0]
  const myDriver = standings?.drivers?.find(
    (d) => isProfileDriver(d.Driver, driverCode)
  )
  const winners = lastRace?.race?.Results?.filter(result => result.positionText === '1') ?? []
  const winner = winners[0]
  const fastestLap = lastRace?.race?.Results?.find(
    (r) => r.FastestLap?.rank === '1'
  )

  const leaderName = leader
    ? `${leader.Driver?.givenName?.[0]}. ${leader.Driver?.familyName}`
    : '—'
  const leaderGap = standings?.drivers?.[1]
    ? `+${Number((parseFloat(standings.drivers[0].points) - parseFloat(standings.drivers[1].points)).toFixed(2))} pts`
    : '—'

  const winnerName = winner
    ? `${winner.Driver?.givenName?.[0]}. ${winner.Driver?.familyName}`
    : '—'
  const raceName = lastRace?.race?.raceName?.replace(' Grand Prix', ' GP') ?? '—'

  const fastestTime = fastestLap?.FastestLap?.Time?.time ?? '—'
  const fastestName = fastestLap
    ? `${fastestLap.Driver?.givenName?.[0]}. ${fastestLap.Driver?.familyName}`
    : '—'

  const myPos = myDriver ? /^\d+$/.test(myDriver.positionText) ? `P${myDriver.position}` : myDriver.positionText || '—' : '—'
  const myPts = myDriver ? `${myDriver.points} pts` : '—'
  const myDriverInfo = DRIVERS.find(d => d.code === driverCode)

  return (
    <section aria-label="Season snapshot" className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
      <StatBlock
        label={`Your driver · ${season}`}
        value={myPos}
        sub={`${myDriverInfo?.lastName ?? '—'} · ${myPts}`}
        accent
        href="#driver"
      />
      <StatBlock
        label={`${season} ${upcoming ? 'Championship Margin' : 'Championship Lead'}`}
        value={leaderGap}
        sub={leader ? `${leaderName}${upcoming ? ' · final margin' : ' leads'}` : 'Standings pending'}
        href="#standings"
      />
      <StatBlock
        label={`${season} Last Race · Fastest Lap`}
        value={fastestTime}
        sub={`${fastestName} · ${raceName}`}
        href="#last-race"
      />
      <StatBlock
        label={`${season} Last Race · Winner`}
        value={winnerName}
        sub={winners.length > 1 ? `${raceName} · shared win` : raceName}
        href="#last-race"
      />
    </section>
  )
}
