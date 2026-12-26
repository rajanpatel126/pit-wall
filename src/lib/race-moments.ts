import type { JolpicaRace, JolpicaResult } from '@/types/jolpica'

interface Participant {
  id: string
  number: number
  stopLap: number
  laneSeconds: number
  compound: string
}

interface Moment {
  slug: string
  season: number
  round: string
  date: string
  session: number
  circuit: string
  lap: number
  question: string
  context: string
  choices: [string, string]
  actual: 0 | 1
  outcome: string
  comparisonLap?: number
  driverCodes: string[]
  lead: Participant
  rival: Participant
  // UTC lap starts, in the order lead then rival. Each pair is from the same session.
  samples: [number, string, string][]
  strategy: string
  reality: string
}

export const moments: Moment[] = [{
  slug: 'silverstone-2024-lap-38',
  season: 2024,
  round: '12',
  date: '2024-07-07',
  session: 9558,
  circuit: 'Silverstone',
  lap: 38,
  question: 'Would you box Norris on lap 38?',
  context: 'The track is drying. Norris leads Hamilton on intermediates. Both switched to them after lap 27. Hamilton is coming in for slicks. Do you cover the stop or give Norris another lap?',
  choices: ['Box now', 'Stay out'],
  actual: 1,
  outcome: 'Norris stayed out for one more lap',
  driverCodes: ['NOR', 'HAM'],
  lead: { id: 'lando-norris', number: 4, stopLap: 39, laneSeconds: 30.3, compound: 'Soft' },
  rival: { id: 'lewis-hamilton', number: 44, stopLap: 38, laneSeconds: 30, compound: 'Soft' },
  samples: [
    [35, '14:57:31.466', '14:57:34.436'],
    [36, '14:59:14.325', '14:59:16.820'],
    [37, '15:00:56.712', '15:00:58.721'],
    [38, '15:02:36.581', '15:02:38.413'],
    [39, '15:04:14.487', '15:04:15.601'],
    [40, '15:05:51.295', '15:06:13.073'],
    [41, '15:07:46.110', '15:07:43.491'],
    [42, '15:09:15.862', '15:09:13.478'],
    [43, '15:10:45.816', '15:10:43.050'],
    [44, '15:12:15.363', '15:12:12.874'],
    [45, '15:13:44.846', '15:13:42.570'],
  ],
  strategy: 'The leader has the most to lose if slicks are still too cold. Waiting gives McLaren another look at the track, but it also gives Hamilton a lap on the new tyres first.',
  reality: 'That 21-second lead? Hamilton had already stopped. Once both cars were through the pits, Norris was behind. The difference in pit-lane time alone was only three tenths.',
}, {
  slug: 'spa-2024-lap-26',
  season: 2024, round: '14', date: '2024-07-28', session: 9574, circuit: 'Spa', lap: 26,
  question: 'Would you keep Russell out at Spa?',
  context: 'Hamilton is coming in for fresh hards. Russell has been on his hard tyres since lap 11. With 18 laps left after this one, do you take the track position or stop for fresh rubber?',
  choices: ['Stop again', 'Stay out'],
  actual: 1,
  outcome: 'Russell went to the flag on one stop',
  comparisonLap: 44,
  driverCodes: ['RUS', 'HAM'],
  lead: { id: 'george-russell', number: 63, stopLap: 10, laneSeconds: 22.6, compound: 'Hard' },
  rival: { id: 'lewis-hamilton', number: 44, stopLap: 26, laneSeconds: 22.7, compound: 'Hard' },
  samples: [
    [26, '13:49:46.121', '13:49:36.811'],
    [27, '13:51:33.924', '13:51:28.893'],
    [28, '13:53:21.568', '13:53:30.084'],
    [29, '13:55:09.272', '13:55:17.526'],
    [30, '13:56:57.046', '13:57:04.977'],
    [31, '13:58:44.739', '13:58:51.905'],
    [32, '14:00:32.037', '14:00:39.129'],
    [33, '14:02:19.777', '14:02:26.166'],
    [34, '14:04:07.173', '14:04:12.921'],
    [35, '14:05:54.454', '14:05:59.782'],
    [36, '14:07:41.964', '14:07:46.546'],
    [37, '14:09:29.628', '14:09:33.365'],
    [38, '14:11:17.507', '14:11:20.385'],
    [39, '14:13:05.207', '14:13:07.134'],
    [40, '14:14:52.974', '14:14:54.296'],
    [41, '14:16:40.702', '14:16:41.335'],
    [42, '14:18:28.440', '14:18:28.916'],
    [43, '14:20:15.926', '14:20:16.349'],
    [44, '14:22:03.136', '14:22:03.721'],
  ],
  strategy: 'A second stop would have put Russell behind Hamilton. Staying out made Hamilton catch him and then find a way past. That last part was the gamble.',
  reality: 'Russell crossed the line first, then his car failed the minimum weight check. Hamilton took the official win. The timing alone cannot tell us whether another stop would have changed the weight finding.',
}]

export function lapGaps(moment: Moment) {
  let previousLap = 0
  let previousLead = 0
  let previousRival = 0
  return moment.samples.map(([lap, lead, rival]) => {
    const first = Date.parse(`${moment.date}T${lead}Z`)
    const second = Date.parse(`${moment.date}T${rival}Z`)
    if (!Number.isSafeInteger(lap) || lap <= previousLap || !Number.isFinite(first) ||
        !Number.isFinite(second) || first <= previousLead || second <= previousRival) {
      throw new Error('Invalid lap timing for ' + moment.slug)
    }
    previousLap = lap
    previousLead = first
    previousRival = second
    return { lap, lead, rival, gapMs: first - second }
  })
}

export function prepareMoment(moment: Moment, race: JolpicaRace, results: JolpicaResult[]) {
  if (race.date !== moment.date || race.season !== String(moment.season) || race.round !== moment.round) {
    throw new Error('Race does not match ' + moment.slug)
  }
  function participant(entry: Participant) {
    const result = results.find(row => row.Driver.driverId === entry.id && row.number === String(entry.number))
    if (!result) throw new Error('Driver does not match ' + moment.slug)
    return {
      ...entry, name: result.Driver.familyName, team: result.Constructor.name,
      constructorId: result.Constructor.constructorId, finish: result.positionText,
    }
  }
  const gaps = lapGaps(moment)
  const before = gaps.find(row => row.lap === moment.lap)
  const after = gaps.find(row => row.lap === (moment.comparisonLap ?? Math.max(moment.lead.stopLap, moment.rival.stopLap) + 2))
  if (!before || !after) throw new Error('Missing comparison laps for ' + moment.slug)
  return {
    slug: moment.slug, season: moment.season, session: moment.session, lap: moment.lap,
    question: moment.question, context: moment.context, choices: moment.choices, actual: moment.actual, outcome: moment.outcome,
    strategy: moment.strategy, reality: moment.reality, raceName: race.raceName,
    lead: participant(moment.lead), rival: participant(moment.rival), gaps, before, after,
  }
}

export type RaceMoment = ReturnType<typeof prepareMoment>
