import type { JolpicaRace } from '@/types/jolpica'

// Published calendar and start times, checked 23 December 2026.
export const CALENDAR_2027_SOURCE = 'https://www.formula1.com/en/latest/article/official-grand-prix-start-times-for-2027-f1-season-confirmed.1rQfmyNMmlfKoSXqRXuP6G'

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

// Published local sprint, qualifying and race hours, with the event's UTC offset.
const starts: [number | null, number, number, number][] = [
  [15, 19, 18, 3], [null, 20, 21, 3], [12, 16, 15, 10], [11, 15, 15, 9],
  [null, 16, 15, 8], [null, 16, 16, -4], [12, 16, 15, -4], [12, 16, 15, 2],
  [null, 16, 15, 1], [12, 16, 15, 1], [null, 16, 15, 2], [null, 16, 15, 2],
  [null, 16, 15, 2], [12, 16, 15, 2], [null, 16, 15, 2], [null, 16, 15, 4],
  [null, 16, 15, 3], [null, 21, 20, 8], [null, 16, 15, -5], [null, 15, 14, -6],
  [11, 15, 14, -3], [null, 20, 20, -8], [17, 21, 19, 3], [14, 18, 17, 4],
]

function utcSession(date: string, hour: number, offset: number, dayOffset = 0) {
  const instant = new Date(Date.parse(`2027-${date}T00:00:00Z`) + (dayOffset * 24 + hour - offset) * 3_600_000).toISOString()
  return { date: instant.slice(0, 10), time: `${instant.slice(11, 19)}Z` }
}

export const calendar2027: JolpicaRace[] = rounds.map(([start, end, name, circuitId, circuitName, locality, country], index) => {
  const [sprint, qualifying, race, offset] = starts[index]
  // Melbourne's clocks change overnight between Saturday and Sunday.
  const saturdayOffset = circuitId === 'albert_park' ? 11 : offset
  return {
    season: '2027', round: String(index + 1), raceName: `${name} Grand Prix`,
    ...utcSession(end, race, offset), weekendStart: `2027-${start}`,
    Qualifying: utcSession(end, qualifying, saturdayOffset, -1),
    ...(sprint === null ? {} : { Sprint: utcSession(end, sprint, saturdayOffset, -1) }),
    weekendFormat: sprintRounds.has(index + 1) ? 'sprint' : 'standard',
    Circuit: { circuitId, circuitName, Location: { lat: '', long: '', locality, country } },
  }
})
