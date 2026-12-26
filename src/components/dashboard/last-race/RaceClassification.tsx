import ClassificationTable from '@/components/dashboard/ClassificationTable'
import { finishTime } from '@/lib/classification'
import type { JolpicaRaceResult, JolpicaResult } from '@/types/jolpica'

export default function RaceClassification({ race, sessionLabel = 'Race', fitSummary }: { race: JolpicaRaceResult; sessionLabel?: string; fitSummary?: boolean }) {
  const winner = race.Results.find(row => row.positionText === '1')
  const columns = [
    { label: 'Grid', value: (result: JolpicaResult) => Number(result.grid) > 0 ? result.grid : null },
    { label: 'Laps', value: (result: JolpicaResult) => result.laps },
    { label: 'Time / gap / status', value: (result: JolpicaResult) => finishTime(result, winner), alignLeft: true },
  ]
  return (
    <ClassificationTable race={race} sessionLabel={sessionLabel} results={race.Results}
      columns={columns} points={result => result.points} fitSummary={fitSummary} />
  )
}
