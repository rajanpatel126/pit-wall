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

test('distinct shared-car entries count once each in historical progression', () => {
  const driver = { id: 'a', code: 'AAA', name: 'Driver A', officialPoints: 5 }
  const first = { round: '1', driverId: 'a', kind: 'race', entryId: 'car-1', points: 2 }
  const second = { ...first, entryId: 'car-2', points: 3 }
  const result = buildProgression([driver], [first, second, first])
  assert.deepEqual(result.series[0].points, [5])
})
