import type { JolpicaRace } from '@/types/jolpica'

// Published calendar, checked 23 December 2026. Exact session times come from Jolpica.
export const CALENDAR_2027_SOURCE = 'https://www.formula1.com/en/racing/2027'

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

export const calendar2027: JolpicaRace[] = rounds.map(([start, end, name, circuitId, circuitName, locality, country], index) => ({
  season: '2027', round: String(index + 1), raceName: `${name} Grand Prix`,
  date: `2027-${end}`, weekendStart: `2027-${start}`,
  weekendFormat: sprintRounds.has(index + 1) ? 'sprint' : 'standard',
  Circuit: { circuitId, circuitName, Location: { lat: '', long: '', locality, country } },
}))
