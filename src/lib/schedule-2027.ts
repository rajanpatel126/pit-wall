import type { JolpicaRace } from '@/types/jolpica'

// Published calendar and start times, checked 23 December 2026.
export const CALENDAR_2027_SOURCE = 'https://www.fia.com/events/fia-formula-one-world-championship/season-2027/2027-fia-formula-1-start-times'

// https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/
const sprintRounds = new Set([1, 3, 4, 7, 8, 10, 14, 21, 23, 24])

const rounds = [
  ['03-12', '03-14', 'Bahrain', 'bahrain', 'Bahrain International Circuit', 'Sakhir', 'Bahrain'],
  ['03-19', '03-21', 'Saudi Arabian', 'jeddah', 'Jeddah Corniche Circuit', 'Jeddah', 'Saudi Arabia'],
  ['04-02', '04-04', 'Australian', 'albert_park', 'Albert Park Circuit', 'Melbourne', 'Australia'],
  ['04-09', '04-11', 'Japanese', 'suzuka', 'Suzuka Circuit', 'Suzuka', 'Japan'],
  ['04-16', '04-18', 'Chinese', 'shanghai', 'Shanghai International Circuit', 'Shanghai', 'China'],
  ['04-30', '05-02', 'Miami', 'miami', 'Miami International Autodrome', 'Miami', 'USA'],
  ['05-21', '05-23', 'Canadian', 'villeneuve', 'Circuit Gilles Villeneuve', 'Montreal', 'Canada'],
  ['06-04', '06-06', 'Monaco', 'monaco', 'Circuit de Monaco', 'Monte Carlo', 'Monaco'],
  ['06-18', '06-20', 'Portuguese', 'portimao', 'Autódromo Internacional do Algarve', 'Portimão', 'Portugal'],
  ['07-02', '07-04', 'British', 'silverstone', 'Silverstone Circuit', 'Silverstone', 'United Kingdom'],
  ['07-09', '07-11', 'Austrian', 'red_bull_ring', 'Red Bull Ring', 'Spielberg', 'Austria'],
  ['07-23', '07-25', 'Belgian', 'spa', 'Circuit de Spa-Francorchamps', 'Spa', 'Belgium'],
  ['07-30', '08-01', 'Hungarian', 'hungaroring', 'Hungaroring', 'Budapest', 'Hungary'],
  ['09-03', '09-05', 'Italian', 'monza', 'Autodromo Nazionale Monza', 'Monza', 'Italy'],
  ['09-10', '09-12', 'Spanish', 'madring', 'Madring', 'Madrid', 'Spain'],
  ['09-24', '09-26', 'Azerbaijan', 'baku', 'Baku City Circuit', 'Baku', 'Azerbaijan'],
  ['10-01', '10-03', 'Turkish', 'istanbul', 'Istanbul Park', 'Istanbul', 'Türkiye'],
  ['10-08', '10-10', 'Singapore', 'marina_bay', 'Marina Bay Street Circuit', 'Singapore', 'Singapore'],
  ['10-22', '10-24', 'United States', 'austin', 'Circuit of the Americas', 'Austin', 'USA'],
  ['10-29', '10-31', 'Mexico City', 'rodriguez', 'Autódromo Hermanos Rodríguez', 'Mexico City', 'Mexico'],
  ['11-05', '11-07', 'São Paulo', 'interlagos', 'Autódromo José Carlos Pace', 'São Paulo', 'Brazil'],
  ['11-18', '11-20', 'Las Vegas', 'vegas', 'Las Vegas Strip Circuit', 'Las Vegas', 'USA'],
  ['12-03', '12-05', 'Qatar', 'losail', 'Lusail International Circuit', 'Lusail', 'Qatar'],
  ['12-10', '12-12', 'Abu Dhabi', 'yas_marina', 'Yas Marina Circuit', 'Abu Dhabi', 'UAE'],
] as const

// FIA local FP1, FP2/SQ, FP3/Sprint, qualifying and race hours, plus race-day UTC offset.
const starts: [number, number, number, number, number, number][] = [
  [14.5, 18.5, 15, 19, 18, 3], [16.5, 20, 16.5, 20, 21, 3],
  [12.5, 16.5, 12, 16, 15, 10], [11.5, 15.5, 11, 15, 15, 9],
  [13.5, 17, 12.5, 16, 15, 8], [13.5, 17, 12.5, 16, 16, -4],
  [12.5, 16.5, 12, 16, 15, -4], [12.5, 16.5, 12, 16, 15, 2],
  [13.5, 17, 12.5, 16, 15, 1], [12.5, 16.5, 12, 16, 15, 1],
  [13.5, 17, 12.5, 16, 15, 2], [13.5, 17, 12.5, 16, 15, 2],
  [13.5, 17, 12.5, 16, 15, 2], [12.5, 16.5, 12, 16, 15, 2],
  [13.5, 17, 12.5, 16, 15, 2], [12.5, 16, 12.5, 16, 15, 4],
  [13.5, 17, 12.5, 16, 15, 3], [17.5, 21, 17.5, 21, 20, 8],
  [12.5, 16, 12.5, 16, 15, -5], [11.5, 15, 11.5, 15, 14, -6],
  [11.5, 15.5, 11, 15, 14, -3], [16.5, 20, 16.5, 20, 20, -8],
  [16.5, 20.5, 17, 21, 19, 3], [13.5, 17.5, 14, 18, 17, 4],
]

function utcSession(date: string, hour: number, offset: number, dayOffset = 0) {
  const instant = new Date(Date.parse(`2027-${date}T00:00:00Z`) + (dayOffset * 24 + hour - offset) * 3_600_000).toISOString()
  return { date: instant.slice(0, 10), time: `${instant.slice(11, 19)}Z` }
}

export const calendar2027: JolpicaRace[] = rounds.map(([start, end, name, circuitId, circuitName, locality, country], index) => {
  const [first, second, third, qualifying, race, offset] = starts[index]
  // Melbourne's clocks change overnight between Saturday and Sunday.
  const practiceOffset = circuitId === 'albert_park' ? 11 : offset
  const sprint = sprintRounds.has(index + 1)
  return {
    season: '2027', round: String(index + 1), raceName: `${name} Grand Prix`,
    ...utcSession(end, race, offset), localDate: `2027-${end}`, weekendStart: `2027-${start}`,
    FirstPractice: utcSession(start, first, practiceOffset),
    Qualifying: utcSession(end, qualifying, practiceOffset, -1),
    ...(sprint ? {
      SprintQualifying: utcSession(start, second, practiceOffset),
      Sprint: utcSession(end, third, practiceOffset, -1),
    } : {
      SecondPractice: utcSession(start, second, practiceOffset),
      ThirdPractice: utcSession(end, third, practiceOffset, -1),
    }),
    weekendFormat: sprint ? 'sprint' : 'standard',
    Circuit: { circuitId, circuitName, Location: { lat: '', long: '', locality, country } },
  }
})

const sessionFields = ['FirstPractice', 'SecondPractice', 'ThirdPractice', 'Qualifying', 'Sprint', 'SprintQualifying'] as const

/** Fill unpublished times only while the upstream round still agrees with the FIA snapshot. */
export function completePublishedSchedule(race: JolpicaRace): JolpicaRace {
  const published = calendar2027.find(item => item.round === race.round && item.Circuit.circuitId === race.Circuit.circuitId)
  if (!published || race.season !== '2027' || (race.date !== published.date && race.date !== published.localDate)) return race
  if (race.weekendStart && race.weekendStart !== published.weekendStart) return race
  const sameTime = (a?: string, b?: string) => a?.replace(/Z$/, '') === b?.replace(/Z$/, '')
  if (race.time && (race.date !== published.date || !sameTime(race.time, published.time))) return race
  for (const field of sessionFields) {
    const provided = race[field], official = published[field]
    if (provided && (!official || provided.date !== official.date || (provided.time && !sameTime(provided.time, official.time)))) return race
  }
  if (race.SprintShootout || (race.weekendFormat && race.weekendFormat !== published.weekendFormat)) return race
  const completed = { ...race, date: published.date, time: race.time || published.time, localDate: published.localDate, weekendStart: race.weekendStart ?? published.weekendStart, weekendFormat: published.weekendFormat }
  for (const field of sessionFields) {
    if (!completed[field]?.time && published[field]) completed[field] = published[field]
  }
  return completed
}
