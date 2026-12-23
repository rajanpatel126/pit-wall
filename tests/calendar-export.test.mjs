import assert from 'node:assert/strict'
import test from 'node:test'
import { buildCalendar } from '../src/lib/calendar-export.ts'

test('calendar uses UTC, folds long UTF-8 lines and escapes feed text', () => {
  const text = buildCalendar(2027, [{ id: '2027-1-race', title: 'São Paulo, Brazil; Grand Prix\n' + 'é'.repeat(80), location: 'Track', start: '2027-11-07T18:00:00Z' }], 30, new Date('2026-12-23T00:00:00Z'))
  assert.match(text, /DTSTART:20271107T180000Z/)
  assert.match(text, /TRIGGER:-PT30M/)
  assert.match(text, /São Paulo\\, Brazil\\; Grand Prix\\n/)
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75)
})

test('all-day dates do not create invented session times or alarms', () => {
  const text = buildCalendar(2027, [{ id: '2027-1-dates', title: 'Bahrain dates', location: 'Sakhir', start: '2027-03-12', end: '2027-03-15', allDay: true }], 30)
  assert.match(text, /DTSTART;VALUE=DATE:20270312/)
  assert.match(text, /DTEND;VALUE=DATE:20270315/)
  assert.doesNotMatch(text, /VALARM/)
})
