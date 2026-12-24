import assert from 'node:assert/strict'
import test from 'node:test'
import { automaticSeason, currentSeason, parseSeason, seasonFinished, seasonUrl } from '../src/lib/season.ts'
import { sessionStart, raceDayPassed, weekendSessions, nextWeekendSession, sessionStatus } from '../src/lib/race-time.ts'
import { calendar2027, completePublishedSchedule } from '../src/lib/schedule-2027.ts'
import { DRIVERS, driverNumberForSeason, selectableDrivers } from '../src/lib/teams.ts'

test('automatic rollover follows the UTC calendar year', () => {
  assert.equal(currentSeason(new Date('2026-12-31T23:59:59Z')), 2026)
  assert.equal(currentSeason(new Date('2027-01-01T00:00:00Z')), 2027)
})

test('offseason rollover requires a completed schedule and published next calendar', () => {
  const finished = seasonFinished([{ date: '2026-12-06' }], '2026-12-23')
  assert.equal(finished, true)
  assert.equal(automaticSeason(2026, finished, true), 2027)
  assert.equal(automaticSeason(2026, finished, false), 2026)
  assert.equal(seasonFinished([], '2026-12-23'), false)
  assert.equal(seasonFinished([{ date: '2026-12-23' }], '2026-12-23'), false)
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
  assert.equal(sessionStart('2027-03-14', '24:00:00Z'), null)
  assert.equal(sessionStart('2027-02-30', '12:00:00Z'), null)
  assert.equal(raceDayPassed(calendar2027[0], new Date('2027-03-14T22:00:00Z')), false)
  assert.equal(raceDayPassed(calendar2027[0], new Date('2027-03-15T00:00:00Z')), true)
})

test('2027 snapshot contains 24 increasing rounds with published start times', () => {
  assert.equal(calendar2027.length, 24)
  assert.equal(calendar2027[0].date, '2027-03-14')
  assert.equal(calendar2027.at(-1).date, '2027-12-12')
  for (const [index, race] of calendar2027.entries()) {
    assert.equal(race.round, String(index + 1))
    assert.ok(sessionStart(race.date, race.time))
    assert.ok(sessionStart(race.Qualifying.date, race.Qualifying.time))
    if (index) assert.ok(race.date > calendar2027[index - 1].date)
  }
  assert.equal(calendar2027[0].time, '15:00:00Z')
  assert.equal(calendar2027[2].Sprint.time, '01:00:00Z')
  assert.equal(calendar2027[2].time, '05:00:00Z')
  assert.equal(calendar2027[21].date, '2027-11-21')
  assert.equal(calendar2027[21].localDate, '2027-11-20')
  assert.equal(calendar2027[21].time, '04:00:00Z')
  assert.deepEqual(calendar2027[21].FirstPractice, { date: '2027-11-19', time: '00:30:00Z' })
  assert.deepEqual(calendar2027[21].Qualifying, { date: '2027-11-20', time: '04:00:00Z' })
  assert.deepEqual(calendar2027[2].FirstPractice, { date: '2027-04-02', time: '01:30:00Z' })
  assert.ok(calendar2027.every(race => weekendSessions(race).length === 5 && weekendSessions(race).every(session => session.start)))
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

test('2027 fallback includes all five published sessions and ten sprint weekends', () => {
  assert.equal(calendar2027.filter(race => race.weekendFormat === 'sprint').length, 10)
  const sessions = weekendSessions(calendar2027[0])
  assert.deepEqual(sessions.map(session => session.id), ['fp1', 'sq', 'sprint', 'qualifying', 'race'])
  assert.equal(sessions[0].start, '2027-03-12T11:30:00Z')
  assert.equal(sessions[1].start, '2027-03-12T15:30:00Z')
  assert.equal(nextWeekendSession(sessions, Date.parse('2027-03-12T00:00:00Z')).id, 'fp1')
  assert.deepEqual(weekendSessions(calendar2027[1]).map(session => session.id), ['fp1', 'fp2', 'fp3', 'qualifying', 'race'])
})

test('matching upstream rounds can use official times while revised rounds remain authoritative', () => {
  const published = calendar2027[0]
  const incomplete = { season: published.season, round: published.round, raceName: published.raceName, Circuit: published.Circuit, date: published.date }
  assert.deepEqual(completePublishedSchedule(incomplete).FirstPractice, published.FirstPractice)
  const revised = { ...incomplete, time: '16:00:00Z' }
  assert.equal(completePublishedSchedule(revised), revised)
  const revisedPractice = { ...incomplete, FirstPractice: { date: '2027-03-12', time: '12:00:00Z' } }
  assert.equal(completePublishedSchedule(revisedPractice), revisedPractice)
  const vegas = calendar2027[21]
  const incompleteVegas = { season: vegas.season, round: vegas.round, raceName: vegas.raceName, Circuit: vegas.Circuit, date: vegas.localDate }
  assert.equal(completePublishedSchedule(incompleteVegas).date, '2027-11-21')
})

test('sprint session selection respects scheduled UTC starts', () => {
  const race = {
    ...calendar2027[0],
    FirstPractice: { date: '2027-03-12', time: '11:00:00Z' },
    SprintQualifying: { date: '2027-03-12', time: '15:00:00Z' },
    Sprint: { date: '2027-03-13', time: '11:00:00Z' },
    Qualifying: { date: '2027-03-13', time: '16:00:00Z' },
    time: '15:00:00Z',
  }
  const sessions = weekendSessions(race)
  const now = Date.parse('2027-03-12T12:00:00Z')
  assert.equal(nextWeekendSession(sessions, now).id, 'sq')
  assert.equal(sessionStatus(sessions[0], now), 'Scheduled start passed')
  assert.equal(sessionStatus(sessions[1], now), 'Upcoming')
})
