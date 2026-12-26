import type { JolpicaResult } from '@/types/jolpica'

function milliseconds(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return null
  const number = Number(value)
  return Number.isSafeInteger(number) ? number : null
}

export function finishTime(result: JolpicaResult, winner?: JolpicaResult): string | null {
  if (!/^\d+$/.test(result.positionText)) {
    return result.status && result.status !== 'Classified' ? result.status : result.positionText
  }
  if (result.positionText === '1') return result.Time?.time ?? null
  const reported = result.Time?.time || result.status
  if (/^\+\d+ laps?$/i.test(reported)) return reported
  const completed = milliseconds(result.laps)
  const distance = milliseconds(winner?.laps)
  if (distance && completed !== null && completed < distance) {
    const deficit = distance - completed
    return '+' + deficit + (deficit === 1 ? ' lap' : ' laps')
  }
  if (completed === null || !distance || completed !== distance) return null
  // Jolpica can supply a relative time directly while F1DB stores total race time.
  if (/^\+\d/.test(reported)) return reported
  const total = milliseconds(result.Time?.millis)
  const winningTime = milliseconds(winner?.Time?.millis)
  if (total === null || !winningTime || total < winningTime) return null
  return '+' + ((total - winningTime) / 1000).toFixed(3) + ' s'
}
