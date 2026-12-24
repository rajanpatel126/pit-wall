import assert from 'node:assert/strict'
import test from 'node:test'
import { checkResultPage, finiteNumericText, mergeResultPages } from '../src/lib/result-pages.ts'

const entry = (id, position) => ({ Driver: { driverId: id, givenName: 'Test', familyName: id }, Constructor: { constructorId: 'team', name: 'Test team' }, position: String(position), points: '0', number: String(position) })
const race = (round, Results) => ({ season: '2026', round: String(round), raceName: 'Grand Prix', date: '2026-03-01', Circuit: { circuitId: 'example', circuitName: 'Example Circuit', Location: { country: 'Example' } }, Results })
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
  assert.throws(() => mergeResultPages([page(race(1, [result])), page({ ...race(1, [entry('two', 2)]), date: '2026-03-02' })], 2026, 'results'), /Conflicting race/)
})

test('pagination rejects changing totals and mismatched offsets', () => {
  const response = { MRData: { total: '120', offset: '100', limit: '100', RaceTable: { Races: [] } } }
  assert.deepEqual(checkResultPage(response, 100, 120), { total: 120, limit: 100 })
  assert.throws(() => checkResultPage(response, 0), /Invalid season/)
  assert.throws(() => checkResultPage(response, 100, 121), /Invalid season/)
  assert.throws(() => checkResultPage({ MRData: { ...response.MRData, RaceTable: undefined } }, 100), /Invalid race/)
})

test('numeric provider fields retain missing values and permit recorded fractional points', () => {
  for (const value of [null, undefined, '', ' ', 'NaN', 'Infinity', '0x10', 0]) assert.equal(finiteNumericText(value), false)
  for (const value of ['0', '2.5', '-1']) assert.equal(finiteNumericText(value), true)
})
