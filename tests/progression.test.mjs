import assert from 'node:assert/strict'
import test from 'node:test'
import { buildProgression } from '../src/lib/progression.ts'

test('progression aggregates race and sprint points without double-counting pages', () => {
  const driver = { id: 'a', code: 'AAA', name: 'Driver A', officialPoints: 31 }
  const race = { round: '1', driverId: 'a', kind: 'race', points: 25 }
  const result = buildProgression([driver], [race, race, { round: '1', driverId: 'a', kind: 'sprint', points: 8 }, { round: '2', driverId: 'b', kind: 'race', points: 25 }, { round: '3', driverId: 'a', kind: 'race', points: 2 }])
  assert.deepEqual(result.rounds, [1, 2, 3])
  assert.deepEqual(result.series[0].points, [33, 33, 35])
  assert.equal(result.series[0].officialPoints, 31)
})
