import type { JolpicaRace } from '@/types/jolpica'
import { useCircuitLayout } from '@/lib/use-circuit-layout'

export default function CircuitThumbnail({ race }: { race: JolpicaRace }) {
  const { path, exact, viewBox } = useCircuitLayout(race)
  if (!path) return null

  return (
    <svg
      role="img"
      aria-label={`${race.Circuit.circuitName} ${exact ? race.season + ' layout' : 'reference map'}`}
      viewBox={viewBox}
      className="h-14 w-full shrink-0 text-ink-secondary"
    >
      <path d={path} transform={exact?.transform ?? undefined} fill="none" stroke="currentColor"
        strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
