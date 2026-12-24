import assert from 'node:assert/strict'
import test from 'node:test'
import { comparePositions, racePositions, qualifyingPositions } from '../src/lib/comparison.ts'

test('head-to-head counts shared rounds only', () => {
  assert.deepEqual(comparePositions(new Map([['1', 2], ['2', 1], ['3', 4], ['4', 5]]), new Map([['1', 3], ['2', 1], ['3', 2], ['5', 3]])), { first: 1, second: 1, ties: 1, compared: 3 })
})

test('race comparison excludes non-classified finishes', () => {
  const driver = { driverId: 'driver' }
  assert.deepEqual([...racePositions([
    { round: '1', Results: [{ Driver: driver, position: '3', positionText: '3' }] },
    { round: '2', Results: [{ Driver: driver, position: '12', positionText: 'R' }] },
  ], 'driver')], [['1', 3]])
  assert.deepEqual([...qualifyingPositions([{ round: '1', QualifyingResults: [{ Driver: driver, position: '4' }] }], 'driver')], [['1', 4]])
  assert.deepEqual([...qualifyingPositions([{ round: '2', QualifyingResults: [{ Driver: driver, position: '22', positionText: 'DNQ' }] }], 'driver')], [])
})
