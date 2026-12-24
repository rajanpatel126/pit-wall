'use client'

import { motion } from 'framer-motion'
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
  delay,
}: {
  label: string
  value: string
  sub: string
  accent?: boolean
  delay: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="px-5 py-4 border-r border-b border-white/[0.06] md:border-b-0"
    >
      <div className="text-xs uppercase tracking-widest mb-1 text-white/45 font-cb">
        {label}
      </div>
      <div className={`text-2xl font-bold leading-tight font-kind tnum ${accent ? 'text-accent' : 'text-white'}`}>
        {value}
      </div>
      <div className="text-xs mt-1 text-white/50 font-cb truncate">
        {sub}
      </div>
    </motion.div>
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
    <div className="grid grid-cols-2 md:grid-cols-4 bg-surface border-b border-white/[0.06]">
      <StatBlock
        label={`${season} ${upcoming ? 'Championship Margin' : 'Championship Lead'}`}
        value={leaderGap}
        sub={leader ? `${leaderName}${upcoming ? ' · final margin' : ' leads'}` : 'Standings pending'}
        delay={0}
      />
      <StatBlock
        label={`${season} Last Race · Fastest Lap`}
        value={fastestTime}
        sub={`${fastestName} · ${raceName}`}
        delay={0.05}
      />
      <StatBlock
        label={`${season} Last Race · Winner`}
        value={winnerName}
        sub={winners.length > 1 ? `${raceName} · shared win` : raceName}
        delay={0.1}
      />
      <StatBlock
        label={`Your Driver · ${season}`}
        value={myPos}
        sub={`${myDriverInfo?.lastName ?? '—'} · ${myPts}`}
        accent
        delay={0.15}
      />
    </div>
  )
}
