import assert from 'node:assert/strict'
import test from 'node:test'
import { latestByDriver, liveStatus } from '../src/lib/live-data.ts'

test('live rows use newest timestamp for each driver regardless of source order', () => {
  const newest = { driver_number: 3, date: '2027-03-14T14:01:00Z', position: 1 }
  const older = { driver_number: 3, date: '2027-03-14T14:00:00Z', position: 2 }
  const other = { driver_number: 1, date: '2027-03-14T14:00:15Z', position: 2 }
  const rows = latestByDriver([newest, other, older])
  assert.equal(rows.get(3), newest)
  assert.equal(rows.get(1), other)
})

test('feed state never claims recent timing for missing, old or implausibly future data', () => {
  const now = Date.parse('2027-03-14T14:00:00Z')
  assert.equal(liveStatus(null, now), 'waiting')
  assert.equal(liveStatus(now - 121_000, now), 'stale')
  assert.equal(liveStatus(now + 61_000, now), 'stale')
  assert.equal(liveStatus(now - 1000, now), 'live')
})
