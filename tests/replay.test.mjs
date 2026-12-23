import assert from 'node:assert/strict'
import test from 'node:test'
import { positionsAt, formatElapsed } from '../src/lib/replay.ts'
import { matchRaceSession } from '../src/lib/openf1-session.ts'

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
