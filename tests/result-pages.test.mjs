import assert from 'node:assert/strict'
import test from 'node:test'
import { mergeResultPages } from '../src/lib/result-pages.ts'

const entry = (id, position) => ({ Driver: { driverId: id }, Constructor: { constructorId: 'team' }, position: String(position), points: '0', number: String(position) })
const race = (round, Results) => ({ season: '2026', round: String(round), raceName: 'Grand Prix', Circuit: {}, Results })
const page = (...Races) => ({ MRData: { RaceTable: { Races } } })

test('season results merge race entries split across pages in finishing order', () => {
  const first = entry('one', 1), second = entry('two', 2), third = entry('three', 3)
  const races = mergeResultPages([page(race(1, [second]), race(2, [third])), page(race(1, [first]))], 2026, 'results')
  assert.deepEqual(races.map(item => item.round), ['1', '2'])
  assert.deepEqual(races[0].Results, [first, second])
})

test('duplicate results and mismatched seasons are rejected', () => {
  const result = entry('one', 1)
  assert.throws(() => mergeResultPages([page(race(1, [result])), page(race(1, [result]))], 2026, 'results'), /Duplicate/)
  assert.throws(() => mergeResultPages([page(race(1, [result]))], 2025, 'results'), /metadata/)
})
