import ClassificationTable from '@/components/dashboard/ClassificationTable'
import type { JolpicaQualifyingResult, JolpicaRace } from '@/types/jolpica'

const TIME_COLUMNS = [
  { key: 'time', label: 'Time' }, { key: 'Q1', label: 'Q1' }, { key: 'Q2', label: 'Q2' }, { key: 'Q3', label: 'Q3' },
] as const

export default function QualifyingClassification({ race, results }: { race: JolpicaRace; results: JolpicaQualifyingResult[] }) {
  const columns = TIME_COLUMNS.filter(column => results.some(result => result[column.key]))
    .map(({ key, label }) => ({ label, value: (result: JolpicaQualifyingResult) => result[key] }))
  return (
    <>
      <ClassificationTable race={race} sessionLabel="Qualifying" results={results} columns={columns} />
      {columns.length === 0 && <p className="text-xs text-ink-muted p-3">Only qualifying positions are available for this race.</p>}
    </>
  )
}
