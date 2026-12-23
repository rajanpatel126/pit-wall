import assert from 'node:assert/strict'
import test from 'node:test'
import { currentSeason, parseSeason, seasonUrl } from '../src/lib/season.ts'
import { sessionStart, raceDayPassed } from '../src/lib/race-time.ts'
import { calendar2027 } from '../src/lib/schedule-2027.ts'
import { DRIVERS, driverNumberForSeason, selectableDrivers } from '../src/lib/teams.ts'

test('automatic rollover follows the UTC calendar year', () => {
  assert.equal(currentSeason(new Date('2026-12-31T23:59:59Z')), 2026)
  assert.equal(currentSeason(new Date('2027-01-01T00:00:00Z')), 2027)
})

test('season parameter accepts only supported four-digit years', () => {
  const now = new Date('2026-12-23T00:00:00Z')
  for (const value of ['1949', '2028', '2027/last', '2027?limit=100', 'current', '', '2027.0']) {
    assert.equal(parseSeason(value, now), null)
  }
  assert.equal(parseSeason(null, now), 2026)
  assert.equal(parseSeason('1950', now), 1950)
  assert.equal(parseSeason('2027', now), 2027)
  assert.equal(seasonUrl('/api/driver?code=VER', 2027), '/api/driver?code=VER&season=2027')
})

test('missing session times stay unknown and UTC starts remain consistent', () => {
  assert.equal(sessionStart('2027-03-14'), null)
  assert.equal(sessionStart('2027-03-14', '15:00:00'), '2027-03-14T15:00:00Z')
  assert.equal(sessionStart('2027-03-14', '25:00:00Z'), null)
  assert.equal(raceDayPassed(calendar2027[0], new Date('2027-03-14T22:00:00Z')), false)
  assert.equal(raceDayPassed(calendar2027[0], new Date('2027-03-15T00:00:00Z')), true)
})

test('2027 snapshot contains 24 increasing rounds with no invented start times', () => {
  assert.equal(calendar2027.length, 24)
  assert.equal(calendar2027[0].date, '2027-03-14')
  assert.equal(calendar2027.at(-1).date, '2027-12-12')
  for (const [index, race] of calendar2027.entries()) {
    assert.equal(race.round, String(index + 1))
    assert.equal(race.time, undefined)
    if (index) assert.ok(race.date > calendar2027[index - 1].date)
  }
})

test('2027 driver selection replaces Ocon with Camara', () => {
  assert.equal(selectableDrivers(2027).length, 22)
  assert.ok(selectableDrivers(2027).some(driver => driver.code === 'CAM'))
  assert.ok(!selectableDrivers(2027).some(driver => driver.code === 'OCO'))
  assert.ok(selectableDrivers(2026).some(driver => driver.code === 'OCO'))
})

test('champion numbers and Camara number are season specific', () => {
  for (const [code, number2026, number2027] of [['VER', 3, 3], ['ANT', 12, 1], ['NOR', 1, 4], ['CAM', 51, 50]]) {
    const driver = DRIVERS.find(item => item.code === code)
    assert.equal(driverNumberForSeason(driver, 2026), number2026)
    assert.equal(driverNumberForSeason(driver, 2027), number2027)
  }
})
