import ClassificationTable from '@/components/dashboard/ClassificationTable'
import type { JolpicaRaceResult, JolpicaResult } from '@/types/jolpica'

const columns = [
  { label: 'Grid', value: (result: JolpicaResult) => Number(result.grid) > 0 ? result.grid : null },
  { label: 'Laps', value: (result: JolpicaResult) => result.laps },
  { label: 'Time / status', value: (result: JolpicaResult) => result.Time?.time ?? result.status, alignLeft: true },
]

export default function RaceClassification({ race, sessionLabel = 'Race', fitSummary }: { race: JolpicaRaceResult; sessionLabel?: string; fitSummary?: boolean }) {
  return (
    <ClassificationTable race={race} sessionLabel={sessionLabel} results={race.Results}
      columns={columns} points={result => result.points} fitSummary={fitSummary} />
  )
}
