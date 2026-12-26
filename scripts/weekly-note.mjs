import { moments, lapGaps } from '../src/lib/race-moments.ts'

const week = Math.floor(Date.now() / 604800000)
const moment = process.argv[2] ? moments.find(item => item.slug === process.argv[2]) : moments[week % moments.length]
if (!moment) throw new Error('Choose a published moment slug.')
const url = 'https://pit-wall-three.vercel.app/moments/' + moment.slug + '?via=newsletter&host=joint'
const gaps = lapGaps(moment).filter(row => row.lap >= moment.lap)
const scale = Math.max(...gaps.map(row => Math.abs(row.gapMs)))
const chart = gaps.map(row => {
  const name = (row.gapMs < 0 ? moment.lead : moment.rival).id.split('-').at(-1)
  const gap = (Math.abs(row.gapMs) / 1000).toFixed(3)
  return 'L' + row.lap + ' ' + name + ' ' + gap + 's ' + '▰'.repeat(Math.max(1, Math.round(Math.abs(row.gapMs) / scale * 12)))
})
console.log([
  '# ' + moment.question, '', moment.context, '', '[Make your call](' + url + ')', '',
  '## What happened', '', moment.outcome + '.', '', 'Who was ahead at each lap start?', '',
  '~~~', ...chart, '~~~', '', '## The Strategist', '', moment.strategy, '',
  '## The Reality Check', '', moment.reality, '',
  '[Check the timing and challenge a friend](' + url + ')', '',
  '[OpenF1 lap data](https://api.openf1.org/v1/laps?session_key=' + moment.session + ') · [F1DB results](https://github.com/f1db/f1db)',
].join('\n'))
