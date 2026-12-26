import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { lapGaps, moments, prepareMoment } from '../src/lib/race-moments.ts'

test('published moments match archived races and car numbers', async () => {
  const slugs = new Set()
  for (const moment of moments) {
    assert.ok(!slugs.has(moment.slug))
    slugs.add(moment.slug)
    const path = new URL('../data/history/' + moment.season + '.json.gz', import.meta.url)
    const season = JSON.parse(gunzipSync(await readFile(path)))
    const event = season.races.find(item => item.race.round === moment.round)
    const story = prepareMoment(moment, event.race, event.Results)
    assert.equal(story.lead.number, moment.lead.number)
    assert.equal(story.rival.number, moment.rival.number)
    assert.equal(story.round, event.race.round)
    assert.ok(Number.isFinite(story.crossingMs))
    assert.deepEqual(moment.driverCodes, [story.lead, story.rival].map(driver => event.Results.find(result => result.Driver.driverId === driver.id).Driver.profileCode))
    assert.ok(story.after.lap > story.before.lap)
    assert.ok(story.gaps.every((row, index) => index === 0 || row.lap === story.gaps[index - 1].lap + 1))
    assert.throws(() => prepareMoment(moment, event.race, []), /Driver does not match/)
    assert.throws(() => prepareMoment(moment, { ...event.race, date: '2024-01-01' }, event.Results), /Race does not match/)
  }
})

test('Silverstone compares same-lap starts and separates the pit cycle', () => {
  const moment = moments.find(item => item.slug === 'silverstone-2024-lap-38')
  const gaps = lapGaps(moment)
  assert.equal(gaps.find(row => row.lap === 38).gapMs, -1832)
  assert.equal(gaps.find(row => row.lap === 40).gapMs, -21778)
  assert.equal(gaps.find(row => row.lap === 41).gapMs, 2619)
  assert.throws(() => lapGaps({ ...moment, samples: [moment.samples[0], moment.samples[0]] }), /Invalid lap timing/)
  assert.throws(() => lapGaps({ ...moment, samples: [[38, 'unknown', '15:02:38.413']] }), /Invalid lap timing/)
})

test('Spa preserves the recorded lead change and official classification', async () => {
  const moment = moments.find(item => item.slug === 'spa-2024-lap-26')
  const season = JSON.parse(gunzipSync(await readFile(new URL('../data/history/2024.json.gz', import.meta.url))))
  const event = season.races.find(item => item.race.round === moment.round)
  const story = prepareMoment(moment, event.race, event.Results)
  assert.equal(story.before.gapMs, 9310)
  assert.equal(story.after.gapMs, -585)
  assert.equal(story.lead.finish, 'DSQ')
  assert.equal(story.rival.finish, '1')
})
