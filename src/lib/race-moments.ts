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
},
{
  slug: 'singapore-2023-lap-44',
  season: 2023, round: '15', date: '2023-09-17', session: 9165, circuit: 'Singapore', lap: 44,
  question: 'Would you give up track position for fresh tyres?',
  context: 'Hamilton has been running on hards since his first stop on lap 20. A virtual safety car slows the field on lap 44. Sainz is ahead. Do you spend the cheaper stop on a set of mediums?',
  choices: ['Pit for mediums', 'Keep the hards'], actual: 0,
  outcome: 'Hamilton pitted under the virtual safety car', comparisonLap: 61,
  driverCodes: ['SAI', 'HAM'],
  lead: { id: 'carlos-sainz-jr', number: 55, stopLap: 20, laneSeconds: 29.4, compound: 'Hard' },
  rival: { id: 'lewis-hamilton', number: 44, stopLap: 44, laneSeconds: 33.5, compound: 'Medium' },
  samples: [
    [44, '13:18:04.498', '13:18:07.013'],
    [45, '13:20:23.074', '13:20:32.808'],
    [46, '13:22:24.463', '13:22:46.354'],
    [47, '13:24:02.306', '13:24:23.290'],
    [48, '13:25:39.961', '13:25:59.180'],
    [49, '13:27:18.038', '13:27:35.288'],
    [50, '13:28:56.381', '13:29:11.506'],
    [51, '13:30:35.005', '13:30:47.973'],
    [52, '13:32:13.050', '13:32:24.441'],
    [53, '13:33:51.284', '13:34:01.002'],
    [54, '13:35:29.579', '13:35:38.704'],
    [55, '13:37:08.688', '13:37:16.516'],
    [56, '13:38:46.890', '13:38:53.858'],
    [57, '13:40:25.373', '13:40:30.248'],
    [58, '13:42:04.262', '13:42:07.356'],
    [59, '13:43:43.511', '13:43:45.339'],
    [60, '13:45:23.182', '13:45:25.526'],
    [61, '13:47:03.243', '13:47:05.337'],
  ],
  strategy: 'A stop under the virtual safety car costs less than a stop at racing speed. The upside is a faster car for the run to the flag.',
  reality: 'Hamilton was more than 21 seconds behind Sainz at the start of lap 46. By lap 61 that gap was down to just over two seconds. He finished third.',
},
{
  slug: 'las-vegas-2023-lap-26',
  season: 2023, round: '21', date: '2023-11-19', session: 9189, circuit: 'Las Vegas', lap: 26,
  question: 'Should Leclerc pit again behind the safety car?',
  context: 'Leclerc has only been on his hards since lap 22. A safety car comes out on lap 26. Verstappen has older tyres. Would you keep the lead or take another set?',
  choices: ['Pit again', 'Stay out'], actual: 1,
  outcome: 'Leclerc stayed out and Verstappen took fresh hards', comparisonLap: 33,
  driverCodes: ['LEC', 'VER'],
  lead: { id: 'charles-leclerc', number: 16, stopLap: 21, laneSeconds: 22.5, compound: 'Hard' },
  rival: { id: 'max-verstappen', number: 1, stopLap: 26, laneSeconds: 21.3, compound: 'Hard' },
  samples: [
    [26, '06:50:14.741', '06:50:18.756'],
    [27, '06:52:04.333', '06:52:12.114'],
    [28, '06:54:58.689', '06:55:03.642'],
    [29, '06:57:45.405', '06:57:47.420'],
    [30, '06:59:25.122', '06:59:28.325'],
    [31, '07:01:03.386', '07:01:06.792'],
    [32, '07:02:40.665', '07:02:44.556'],
    [33, '07:04:18.757', '07:04:21.163'],
  ],
  strategy: 'A second stop buys fresher tyres, but Leclerc would have to regain the places he gave up. His first set of hards was still relatively new.',
  reality: 'The field bunched up behind the safety car. Verstappen went on to win, but Leclerc still recovered second place. The gap over these laps includes the neutralised running.',
},
{
  slug: 'monza-2024-lap-38',
  season: 2024, round: '16', date: '2024-09-01', session: 9590, circuit: 'Monza', lap: 38,
  question: 'Would you gamble on one stop for Leclerc?',
  context: 'Piastri is ahead and about to take another set of hards. Leclerc has been on his set since lap 16. There are 15 laps left after this one. Would you follow McLaren into the pits?',
  choices: ['Pit again', 'Stay out'], actual: 1,
  outcome: 'Leclerc took his first set of hards to the finish', comparisonLap: 53,
  driverCodes: ['LEC', 'PIA'],
  lead: { id: 'charles-leclerc', number: 16, stopLap: 15, laneSeconds: 24.5, compound: 'Hard' },
  rival: { id: 'oscar-piastri', number: 81, stopLap: 38, laneSeconds: 24.6, compound: 'Hard' },
  samples: [
    [38, '13:55:57.904', '13:55:52.366'],
    [39, '13:57:21.606', '13:57:20.478'],
    [40, '13:58:45.324', '13:59:03.848'],
    [41, '14:00:08.946', '14:00:25.970'],
    [42, '14:01:32.637', '14:01:48.215'],
    [43, '14:02:56.287', '14:03:10.458'],
    [44, '14:04:20.156', '14:04:32.566'],
    [45, '14:05:43.646', '14:05:55.314'],
    [46, '14:07:07.289', '14:07:18.865'],
    [47, '14:08:30.866', '14:08:41.374'],
    [48, '14:09:54.613', '14:10:03.669'],
    [49, '14:11:18.153', '14:11:26.510'],
    [50, '14:12:41.531', '14:12:49.453'],
    [51, '14:14:05.018', '14:14:11.905'],
    [52, '14:15:28.694', '14:15:34.363'],
    [53, '14:16:52.392', '14:16:56.299'],
  ],
  strategy: 'The pit stop would cost a chunk of track position. If the hard tyres hold on, Piastri has to make up the gap and pass on track.',
  reality: 'Piastri was 18.524 seconds behind at the start of lap 40. By the start of the last lap that was down to 3.907 seconds. Ferrari had just enough in hand.',
},
{
  slug: 'montreal-2024-lap-45',
  season: 2024, round: '9', date: '2024-06-09', session: 9531, circuit: 'Montreal', lap: 45,
  question: 'Would you leave Norris out on intermediates?',
  context: 'The circuit is drying. Verstappen is ahead and ready to switch to mediums. Norris has a chance to use the drying line on intermediates for another lap or two.',
  choices: ['Switch now', 'Wait for grip'], actual: 1,
  outcome: 'Norris waited two laps for slicks', comparisonLap: 49,
  driverCodes: ['NOR', 'VER'],
  lead: { id: 'lando-norris', number: 4, stopLap: 47, laneSeconds: 23.9, compound: 'Medium' },
  rival: { id: 'max-verstappen', number: 1, stopLap: 45, laneSeconds: 24.2, compound: 'Medium' },
  samples: [
    [45, '19:11:15.550', '19:11:11.712'],
    [46, '19:12:39.082', '19:12:52.285'],
    [47, '19:14:02.410', '19:14:23.203'],
    [48, '19:15:42.240', '19:15:46.060'],
    [49, '19:17:10.285', '19:17:06.644'],
  ],
  strategy: 'A warmer intermediate can still be quick when the racing line is narrow. The risk comes when you have to bring cold slicks up to temperature.',
  reality: 'Norris crossed first at the start of lap 48. One lap later Verstappen was 3.641 seconds ahead. The crossover lasted just long enough to make it interesting.',
},
{
  slug: 'miami-2024-lap-23',
  season: 2024, round: '6', date: '2024-05-05', session: 9507, circuit: 'Miami', lap: 23,
  question: 'Would you match Verstappen’s stop in Miami?',
  context: 'Norris is still on his starting mediums. Verstappen is heading in on lap 23. Do you cover him or keep running and hope for a cheaper stop?',
  choices: ['Cover the stop', 'Extend the stint'], actual: 1,
  outcome: 'Norris extended the stint and caught a safety car', comparisonLap: 31,
  driverCodes: ['NOR', 'VER'],
  lead: { id: 'lando-norris', number: 4, stopLap: 29, laneSeconds: 22, compound: 'Hard' },
  rival: { id: 'max-verstappen', number: 1, stopLap: 23, laneSeconds: 22.1, compound: 'Hard' },
  samples: [
    [23, '20:37:41.150', '20:37:31.612'],
    [24, '20:39:27.964', '20:39:23.577'],
    [25, '20:40:59.960', '20:41:10.722'],
    [26, '20:42:32.205', '20:42:42.918'],
    [27, '20:44:04.390', '20:44:15.353'],
    [28, '20:45:36.436', '20:45:47.805'],
    [29, '20:47:08.500', '20:47:27.238'],
    [30, '20:49:21.836', '20:49:53.608'],
    [31, '20:51:39.917', '20:51:58.124'],
  ],
  strategy: 'Staying out gives you a shot at track position if the race is neutralised. You pay for that option with older tyres.',
  reality: 'The safety car came out on lap 29. Norris stopped that lap and went on to win. The big gap on the chart includes the safety car period.',
},
{
  slug: 'melbourne-2025-lap-44',
  season: 2025, round: '1', date: '2025-03-16', session: 9693, circuit: 'Melbourne', lap: 44,
  question: 'Would you keep Verstappen on slicks in the rain?',
  context: 'The rain is back. Norris is ahead and heading for intermediates. Verstappen can take the lead by staying on his mediums, but the track is getting wetter.',
  choices: ['Take intermediates', 'Stay on slicks'], actual: 1,
  outcome: 'Verstappen stayed out for two more laps', comparisonLap: 48,
  driverCodes: ['VER', 'NOR'],
  lead: { id: 'max-verstappen', number: 1, stopLap: 46, laneSeconds: 18.721, compound: 'Intermediate' },
  rival: { id: 'lando-norris', number: 4, stopLap: 44, laneSeconds: 18.031, compound: 'Intermediate' },
  samples: [
    [44, '05:35:30.116', '05:35:26.527'],
    [45, '05:36:56.786', '05:37:11.972'],
    [46, '05:38:29.899', '05:38:48.458'],
    [47, '05:40:22.390', '05:40:20.047'],
    [48, '05:42:29.680', '05:42:13.687'],
  ],
  strategy: 'A short shower might make a second switch unnecessary. But every wet corner on slicks raises the cost of waiting.',
  reality: 'Verstappen crossed first on lap 46. By the next lap Norris was ahead again. The safety car then compressed the field, and Verstappen finished second.',
},
{
  slug: 'hungaroring-2025-lap-45',
  season: 2025, round: '14', date: '2025-08-03', session: 9928, circuit: 'Hungaroring', lap: 45,
  question: 'Would you finish on one stop with Norris?',
  context: 'Piastri is ahead and heading for a second stop. Norris has been on hard tyres since lap 32. Can he keep them alive for 25 more laps after this one?',
  choices: ['Take fresh hards', 'Keep track position'], actual: 1,
  outcome: 'Norris stayed on the same set of hards', comparisonLap: 70,
  driverCodes: ['NOR', 'PIA'],
  lead: { id: 'lando-norris', number: 4, stopLap: 31, laneSeconds: 20.94, compound: 'Hard' },
  rival: { id: 'oscar-piastri', number: 81, stopLap: 45, laneSeconds: 20.94, compound: 'Hard' },
  samples: [
    [45, '14:03:36.578', '14:03:27.800'],
    [46, '14:04:57.270', '14:04:51.791'],
    [47, '14:06:17.527', '14:06:29.621'],
    [48, '14:07:38.034', '14:07:49.278'],
    [49, '14:08:58.615', '14:09:09.040'],
    [50, '14:10:19.052', '14:10:28.891'],
    [51, '14:11:39.657', '14:11:49.016'],
    [52, '14:13:00.370', '14:13:08.485'],
    [53, '14:14:21.382', '14:14:28.077'],
    [54, '14:15:41.479', '14:15:47.715'],
    [55, '14:17:01.634', '14:17:07.715'],
    [56, '14:18:21.517', '14:18:27.070'],
    [57, '14:19:41.746', '14:19:46.464'],
    [58, '14:21:01.584', '14:21:06.030'],
    [59, '14:22:21.774', '14:22:25.462'],
    [60, '14:23:41.751', '14:23:45.220'],
    [61, '14:25:01.927', '14:25:04.770'],
    [62, '14:26:22.020', '14:26:24.442'],
    [63, '14:27:42.418', '14:27:44.340'],
    [64, '14:29:03.206', '14:29:04.456'],
    [65, '14:30:24.331', '14:30:25.487'],
    [66, '14:31:45.250', '14:31:45.938'],
    [67, '14:33:05.718', '14:33:06.578'],
    [68, '14:34:26.045', '14:34:26.873'],
    [69, '14:35:46.321', '14:35:47.036'],
    [70, '14:37:07.005', '14:37:07.755'],
  ],
  strategy: 'The one-stop plan puts the burden on the chasing car. The question is whether the fresher tyres are enough to make a pass.',
  reality: 'Piastri was 12.094 seconds behind at the start of lap 47. That became 0.750 seconds at the start of lap 70. Norris held on.',
},
{
  slug: 'lusail-2025-lap-7',
  season: 2025, round: '23', date: '2025-11-30', session: 9850, circuit: 'Lusail', lap: 7,
  question: 'Would you pit Piastri under the safety car?',
  context: 'The safety car is out on lap 7. Each set of tyres can run for at most 25 laps. Piastri is ahead of Verstappen. Would you use one of the two stops now?',
  choices: ['Pit under safety car', 'Stay out'], actual: 1,
  outcome: 'McLaren kept Piastri out', comparisonLap: 11,
  driverCodes: ['PIA', 'VER'],
  lead: { id: 'oscar-piastri', number: 81, stopLap: 24, laneSeconds: 29.047, compound: 'Medium' },
  rival: { id: 'max-verstappen', number: 1, stopLap: 7, laneSeconds: 29.97, compound: 'Medium' },
  samples: [
    [7, '16:12:10.123', '16:12:12.764'],
    [8, '16:13:48.594', '16:13:55.047'],
    [9, '16:16:16.005', '16:16:20.599'],
    [10, '16:18:38.567', '16:18:42.067'],
    [11, '16:20:59.648', '16:21:00.742'],
  ],
  strategy: 'With 50 laps to go after lap 7, two 25-lap stints fit exactly. The safety car offers a cheaper stop but leaves no slack in the tyre plan.',
  reality: 'Piastri still led at the start of lap 11. The cost appeared later, when he had to pit under racing conditions. Verstappen won and Piastri finished second.',
},
{
  slug: 'suzuka-2025-lap-20',
  season: 2025, round: '3', date: '2025-04-06', session: 10006, circuit: 'Suzuka', lap: 20,
  question: 'Would you try the undercut with Norris?',
  context: 'Norris is chasing Verstappen on mediums. Piastri is coming in on lap 20. Would you bring Norris in early too, or keep him out to cover Verstappen’s next move?',
  choices: ['Pit early', 'Wait for Verstappen'], actual: 1,
  outcome: 'Norris and Verstappen stopped on the same lap', comparisonLap: 24,
  driverCodes: ['NOR', 'VER'],
  lead: { id: 'lando-norris', number: 4, stopLap: 21, laneSeconds: 23.222, compound: 'Hard' },
  rival: { id: 'max-verstappen', number: 1, stopLap: 21, laneSeconds: 24.397, compound: 'Hard' },
  samples: [
    [20, '05:33:27.807', '05:33:26.370'],
    [21, '05:35:00.870', '05:34:59.370'],
    [22, '05:36:35.910', '05:36:34.769'],
    [23, '05:38:30.895', '05:38:28.833'],
    [24, '05:40:03.474', '05:40:01.349'],
  ],
  strategy: 'Waiting keeps the two on equal tyre age. An earlier stop could buy a fast lap on fresh tyres, provided the pit exit is clear.',
  reality: 'Both crossed the line to start lap 22 after their stops. Verstappen stayed ahead and won. Norris finished second.',
},
{
  slug: 'silverstone-2025-lap-43',
  season: 2025, round: '12', date: '2025-07-06', session: 9947, circuit: 'Silverstone', lap: 43,
  question: 'Would you switch Norris to slicks with Piastri?',
  context: 'The surface is drying. Piastri is ahead on intermediates and approaching the pit entry. Do you bring both McLarens in together or give Norris another lap?',
  choices: ['Stack both cars', 'Wait one lap'], actual: 1,
  outcome: 'Norris stayed out one lap longer', comparisonLap: 47,
  driverCodes: ['NOR', 'PIA'],
  lead: { id: 'lando-norris', number: 4, stopLap: 44, laneSeconds: 28.214, compound: 'Medium' },
  rival: { id: 'oscar-piastri', number: 81, stopLap: 43, laneSeconds: 40.28, compound: 'Medium' },
  samples: [
    [43, '15:25:17.318', '15:25:15.999'],
    [44, '15:26:56.274', '15:26:53.509'],
    [45, '15:28:35.109', '15:29:03.858'],
    [46, '15:30:33.131', '15:30:37.855'],
    [47, '15:32:04.950', '15:32:09.618'],
  ],
  strategy: 'A second car in the same pit box can lose time waiting. Another lap on intermediates also costs time if the dry line is ready.',
  reality: 'Piastri served a ten-second penalty at his stop. That matters when you read the gap after the pit cycle. Norris won, with Piastri second.',
},
{
  slug: 'silverstone-2026-lap-23',
  season: 2026, round: '9', date: '2026-07-05', session: 11326, circuit: 'Silverstone', lap: 23,
  question: 'Would you cover Hamilton’s first stop with Leclerc?',
  context: 'Both Ferraris are on mediums. Hamilton is heading in on lap 23 and Leclerc is ahead. Would you protect the gap immediately or leave Leclerc out for a couple more laps?',
  choices: ['Cover Hamilton', 'Extend the stint'], actual: 1,
  outcome: 'Leclerc stayed out until lap 25', comparisonLap: 27,
  driverCodes: ['LEC', 'HAM'],
  lead: { id: 'charles-leclerc', number: 16, stopLap: 25, laneSeconds: 28.444, compound: 'Hard' },
  rival: { id: 'lewis-hamilton', number: 44, stopLap: 23, laneSeconds: 34.864, compound: 'Hard' },
  samples: [
    [23, '14:38:40.664', '14:38:50.560'],
    [24, '14:40:14.951', '14:40:24.731'],
    [25, '14:41:49.369', '14:42:24.549'],
    [26, '14:43:23.355', '14:43:56.727'],
    [27, '14:45:16.490', '14:45:29.560'],
  ],
  strategy: 'The gap gives Ferrari room to separate the stops. Waiting keeps the cars out of each other’s way in the pit lane.',
  reality: 'Hamilton served a five-second penalty at his stop. The pit-lane times include that delay. The two Ferraris later switched to softs on the same lap.',
},
{
  slug: 'abu-dhabi-2026-lap-16',
  season: 2026, round: '23', date: '2026-12-06', session: 11436, circuit: 'Abu Dhabi', lap: 16,
  question: 'Would you bring Norris in when Hamilton stops?',
  context: 'Hamilton and Norris started on softs. Hamilton is just ahead at the start of lap 16 and is about to switch to mediums. Would you match the move or extend the opening stint?',
  choices: ['Match the stop', 'Stay out'], actual: 1,
  outcome: 'Norris kept his softs until lap 31', comparisonLap: 20,
  driverCodes: ['NOR', 'HAM'],
  lead: { id: 'lando-norris', number: 1, stopLap: 31, laneSeconds: 21.162, compound: 'Medium' },
  rival: { id: 'lewis-hamilton', number: 44, stopLap: 16, laneSeconds: 21.397, compound: 'Medium' },
  samples: [
    [16, '13:26:25.493', '13:26:24.617'],
    [17, '13:27:56.326', '13:27:57.350'],
    [18, '13:29:26.614', '13:29:46.925'],
    [19, '13:30:56.673', '13:31:15.759'],
    [20, '13:32:27.142', '13:32:44.542'],
  ],
  strategy: 'Staying on track offers a chance to run a longer first stint. Hamilton gets a chance to make up time on fresh mediums.',
  reality: 'At the start of lap 18 Norris was 20.311 seconds ahead, but he still owed a stop. He finished fifth, one place ahead of Hamilton.',
},
{
  slug: 'zandvoort-2023-lap-11',
  season: 2023, round: '13', date: '2023-08-27', session: 9149, circuit: 'Zandvoort', lap: 11,
  question: 'Should Pérez switch back to slicks first?',
  context: 'The track is drying after the opening rain. Pérez is ahead on intermediates, with Verstappen closing. Do you give Pérez the first chance on softs or let his teammate stop first?',
  choices: ['Box Pérez first', 'Box Verstappen first'], actual: 1,
  outcome: 'Verstappen stopped first and came out ahead', comparisonLap: 15,
  driverCodes: ['PER', 'VER'],
  lead: { id: 'sergio-perez', number: 11, stopLap: 12, laneSeconds: 19.4, compound: 'Soft' },
  rival: { id: 'max-verstappen', number: 1, stopLap: 11, laneSeconds: 19.2, compound: 'Soft' },
  samples: [
    [11, '13:17:55.598', '13:17:59.505'],
    [12, '13:19:20.534', '13:19:26.581'],
    [13, '13:20:49.080', '13:21:04.564'],
    [14, '13:22:27.187', '13:22:23.234'],
    [15, '13:23:44.108', '13:23:40.905'],
  ],
  strategy: 'With the track drying, a lap on slicks can be worth more than the gap between teammates. Red Bull had to choose who got that lap first.',
  reality: 'Pérez was 3.907 seconds ahead at the start of lap 11. He trailed by 3.203 seconds at the start of lap 15. The order had flipped.',
},
{
  slug: 'silverstone-2023-lap-33',
  season: 2023, round: '10', date: '2023-07-09', session: 9126, circuit: 'Silverstone', lap: 33,
  question: 'Which tyres would you give Norris at the restart?',
  context: 'The field is slowing for a safety car at Silverstone. Norris has been on mediums since the start. Hamilton is coming in too. Would you put Norris on hard tyres or give him the softer compound for the restart?',
  choices: ['Hard tyres', 'Soft tyres'], actual: 0,
  outcome: 'McLaren fitted hards while Hamilton took softs', comparisonLap: 38,
  driverCodes: ['NOR', 'HAM'],
  lead: { id: 'lando-norris', number: 4, stopLap: 33, laneSeconds: 28.4, compound: 'Hard' },
  rival: { id: 'lewis-hamilton', number: 44, stopLap: 33, laneSeconds: 29.1, compound: 'Soft' },
  samples: [
    [33, '14:52:46.951', '14:53:01.169'],
    [34, '14:54:49.824', '14:55:04.620'],
    [35, '14:57:35.164', '14:57:36.321'],
    [36, '15:00:03.068', '15:00:03.802'],
    [37, '15:02:29.597', '15:02:30.440'],
    [38, '15:04:53.829', '15:04:55.626'],
  ],
  strategy: 'The soft has an advantage in warm-up. A hard set gives Norris more scope to defend over the remaining laps if he survives the restart.',
  reality: 'Hamilton closed right up during the safety car period. Norris held him off and finished second. The closing gap before the restart tells you very little about tyre pace.',
},
{
  slug: 'austin-2023-lap-34',
  season: 2023, round: '18', date: '2023-10-22', session: 9213, circuit: 'Austin', lap: 34,
  question: 'Would you undercut Verstappen in Austin?',
  context: 'Norris is chasing Verstappen on hard tyres. Verstappen is still on mediums. Do you stop first for another set of hards or wait for Red Bull to move?',
  choices: ['Pit first', 'Wait for Red Bull'], actual: 0,
  outcome: 'Norris stopped one lap before Verstappen', comparisonLap: 39,
  driverCodes: ['NOR', 'VER'],
  lead: { id: 'lando-norris', number: 4, stopLap: 34, laneSeconds: 23.3, compound: 'Hard' },
  rival: { id: 'max-verstappen', number: 1, stopLap: 35, laneSeconds: 24.9, compound: 'Hard' },
  samples: [
    [34, '20:00:12.482', '20:00:09.451'],
    [35, '20:01:54.652', '20:01:51.011'],
    [36, '20:03:55.431', '20:03:32.760'],
    [37, '20:05:36.710', '20:05:34.929'],
    [38, '20:07:17.506', '20:07:15.693'],
    [39, '20:08:57.488', '20:08:56.051'],
  ],
  strategy: 'Stopping first gives Norris a chance to gain time on fresh rubber while Verstappen finishes his stint. The catch is finding clear track on the out-lap.',
  reality: 'Norris cut the gap from 3.031 seconds to 1.437 seconds by lap 39. He finished second in the official classification, after Hamilton’s disqualification.',
},
{
  slug: 'interlagos-2023-lap-46',
  season: 2023, round: '20', date: '2023-11-05', session: 9205, circuit: 'Interlagos', lap: 46,
  question: 'Would you cover Pérez’s stop with Alonso?',
  context: 'Alonso is defending against Pérez on mediums. Pérez is about to switch to softs with 25 laps left. Should Aston Martin bring Alonso in at the next opportunity or extend his stint?',
  choices: ['Cover next lap', 'Stay out longer'], actual: 0,
  outcome: 'Alonso came in on lap 47', comparisonLap: 50,
  driverCodes: ['ALO', 'PER'],
  lead: { id: 'fernando-alonso', number: 14, stopLap: 47, laneSeconds: 23.8, compound: 'Soft' },
  rival: { id: 'sergio-perez', number: 11, stopLap: 46, laneSeconds: 23.5, compound: 'Soft' },
  samples: [
    [46, '18:27:53.545', '18:27:56.889'],
    [47, '18:29:09.279', '18:29:17.091'],
    [48, '18:30:29.028', '18:30:50.496'],
    [49, '18:32:02.355', '18:32:05.558'],
    [50, '18:33:17.948', '18:33:20.635'],
  ],
  strategy: 'An immediate response keeps the tyre ages close. Leaving Alonso out longer could help at the end, but Pérez could take the place during the pit cycle.',
  reality: 'Alonso still led Pérez at the start of lap 50. The fight continued all the way to the flag, with Alonso taking third and Pérez fourth.',
}
]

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
    slug: moment.slug, season: moment.season, round: moment.round, session: moment.session, lap: moment.lap,
    crossingMs: Date.parse(`${moment.date}T${before.gapMs < 0 ? before.lead : before.rival}Z`),
    question: moment.question, context: moment.context, choices: moment.choices, actual: moment.actual, outcome: moment.outcome,
    strategy: moment.strategy, reality: moment.reality, raceName: race.raceName,
    lead: participant(moment.lead), rival: participant(moment.rival), gaps, before, after,
  }
}

export type RaceMoment = ReturnType<typeof prepareMoment>
