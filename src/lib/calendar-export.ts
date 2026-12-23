export interface CalendarEvent {
  id: string
  title: string
  location: string
  start: string
  end?: string
  allDay?: boolean
  description?: string
}

function escapeText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,')
}

function foldLine(line: string): string {
  const encoder = new TextEncoder()
  let result = '', bytes = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > 75) {
      result += '\r\n '
      bytes = 1
    }
    result += char
    bytes += size
  }
  return result
}

function utcStamp(value: string): string {
  return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function dateStamp(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error('Invalid calendar date')
  return value.replace(/-/g, '')
}

export function buildCalendar(season: number, events: CalendarEvent[], reminder: number, now = new Date()): string {
  const rows = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Pit Wall//F1 Schedule//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:The Pit Wall F1 ${season}`]
  for (const event of events) {
    rows.push('BEGIN:VEVENT', `UID:${escapeText(event.id)}@pit-wall`, `DTSTAMP:${utcStamp(now.toISOString())}`)
    if (event.allDay) {
      rows.push(`DTSTART;VALUE=DATE:${dateStamp(event.start)}`)
      if (event.end) rows.push(`DTEND;VALUE=DATE:${dateStamp(event.end)}`)
    } else {
      rows.push(`DTSTART:${utcStamp(event.start)}`)
      if (event.end) rows.push(`DTEND:${utcStamp(event.end)}`)
    }
    rows.push(`SUMMARY:${escapeText(event.title)}`, `LOCATION:${escapeText(event.location)}`)
    if (event.description) rows.push(`DESCRIPTION:${escapeText(event.description)}`)
    if (!event.allDay && reminder > 0) rows.push('BEGIN:VALARM', `TRIGGER:-PT${reminder}M`, 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(event.title)}`, 'END:VALARM')
    rows.push('END:VEVENT')
  }
  rows.push('END:VCALENDAR')
  return rows.map(foldLine).join('\r\n') + '\r\n'
}
