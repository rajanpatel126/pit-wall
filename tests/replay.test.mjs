import assert from 'node:assert/strict'
import test from 'node:test'
import { positionsAt, formatElapsed, timingTowerAt } from '../src/lib/replay.ts'
import { matchRaceSession } from '../src/lib/openf1-session.ts'
import { carLocationAt, projectTrack } from '../src/lib/replay-track.ts'

test('replay applies only updates at or before the chosen time', () => {
  const events = [{ time: 0, driver: 3, position: 2 }, { time: 0, driver: 1, position: 1 }, { time: 5, driver: 3, position: 1 }, { time: 5, driver: 1, position: 2 }]
  assert.deepEqual(positionsAt(events, 0), [{ driver: 1, position: 1 }, { driver: 3, position: 2 }])
  assert.deepEqual(positionsAt(events, 5), [{ driver: 3, position: 1 }, { driver: 1, position: 2 }])
  assert.equal(formatElapsed(3661), '1:01:01')
})

test('race matching rejects sprint and ambiguous sessions', () => {
  const race = { date: '2026-12-06', season: '2026' }
  const session = { session_key: 123, year: 2026, session_type: 'Race', session_name: 'Race', date_start: '2026-12-06T13:00:00Z' }
  assert.equal(matchRaceSession(race, [{ ...session, session_name: 'Sprint' }, session]).session_key, 123)
  assert.equal(matchRaceSession(race, [session, { ...session, session_key: 124 }]), null)
  assert.equal(matchRaceSession(race, [{ ...session, date_start: '2026-12-05T13:00:00Z' }]), null)
})

test('confirmed retirements leave the numbered positions and rewind correctly', () => {
  const outcome = { status: 'DNF', time: 10, estimated: true }
  const data = { events: [{ time: 0, driver: 11, position: 1 }, { time: 0, driver: 44, position: 2 }, { time: 12, driver: 11, position: 2 }], drivers: [{ number: 11, outcome }, { number: 44 }] }
  assert.equal(timingTowerAt(data, 9)[0].position, 1)
  assert.deepEqual(timingTowerAt(data, 12), [{ driver: 44, position: 2, outcome: undefined }, { driver: 11, position: null, outcome }])
  assert.equal(timingTowerAt(data, 5)[0].position, 1)
})

test('replay map interpolates nearby samples and omits unavailable positions', () => {
  const samples = [[0, 100, 200], [500, 200, 300], [10_000, 800, 900]]
  assert.equal(carLocationAt(samples, -1), null)
  assert.deepEqual(carLocationAt(samples, 250), [150, 250])
  assert.deepEqual(carLocationAt(samples, 1000), [200, 300])
  assert.equal(carLocationAt(samples, 5000), null)
  assert.deepEqual(carLocationAt(samples, 10_000), [800, 900])
  assert.equal(carLocationAt(samples, 13_000), null)
  const project = projectTrack([[0, 0], [100, 100]], 720, 390)
  assert.deepEqual(project([50, 50]), [360, 195])
  assert.ok(project([100, 100])[0] - project([0, 0])[0] > 600)
  assert.ok(Math.abs(project([0, 0])[1] - project([100, 100])[1]) < 0.01)
})
