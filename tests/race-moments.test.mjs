import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { chronologicalMoments, lapGaps, moments, prepareMoment } from '../src/lib/race-moments.ts'
import { weeklyCall, weekMs } from '../src/lib/weekly-call.ts'

test('weekly calls favor unanswered driver decisions, then other races, then replay', () => {
  const calls = chronologicalMoments.map(item => ({ item }))
  const week = Math.floor(Date.parse('2026-12-23T23:59:59Z') / weekMs)
  assert.equal(Math.floor(Date.parse('2026-12-24T00:00:00Z') / weekMs), week + 1)
  const first = weeklyCall(calls, 'ANT', week)
  assert.ok(first.item.driverCodes.includes('ANT'))
  assert.notEqual(weeklyCall(calls, 'ANT', week + 1), first)
  first.choice = 0
  assert.equal(weeklyCall(calls, 'ANT', week, first.item.slug), first)
  assert.notEqual(weeklyCall(calls, 'ANT', week + 1), first)
  for (const call of calls) if (call.item.driverCodes.includes('ANT')) call.choice = 1
  assert.equal(weeklyCall(calls, 'ANT', week).choice, undefined)
  for (const call of calls) call.choice = 0
  assert.ok(weeklyCall(calls, 'ANT', week).item.driverCodes.includes('ANT'))
})

test('published moments match archived races and car numbers', async () => {
  const slugs = new Set()
  const races = new Set()
  const seasons = new Map()
  for (const moment of moments) {
    assert.ok(!slugs.has(moment.slug))
    slugs.add(moment.slug)
    const raceKey = moment.season + ':' + moment.round
    assert.ok(!races.has(raceKey))
    races.add(raceKey)
    const path = new URL('../data/history/' + moment.season + '.json.gz', import.meta.url)
    if (!seasons.has(moment.season)) seasons.set(moment.season, JSON.parse(gunzipSync(await readFile(path))))
    const season = seasons.get(moment.season)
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

test('My calls keeps its numeric order without changing the published rotation', () => {
  assert.equal(moments[0].slug, 'silverstone-2024-lap-38')
  assert.equal(chronologicalMoments[0].season, 2023)
  assert.deepEqual(chronologicalMoments.slice(0, 10).map(item => Number(item.round)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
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
