// Unix weeks begin Thursday at midnight UTC.
export const weekMs = 7 * 24 * 60 * 60 * 1000

export function weeklyCall<T extends { item: { driverCodes: string[]; slug: string }; choice?: number }>(
  calls: T[], driver: string, week: number, pinned?: string,
) {
  const relevant = calls.filter(call => call.item.driverCodes.includes(driver))
  const unanswered = calls.filter(call => call.choice === undefined)
  const preferred = relevant.filter(call => call.choice === undefined)
  const pool = preferred.length ? preferred : unanswered.length ? unanswered : relevant.length ? relevant : calls
  const previous = calls.find(call => call.item.slug === pinned && call.choice !== undefined)
  return previous ?? pool[week % pool.length]
}
