'use client'

import { useState } from 'react'
import { CalendarPlus, Copy } from 'lucide-react'
import { seasonUrl } from '@/lib/season'

export default function CalendarExport({ season }: { season: number }) {
  const [reminder, setReminder] = useState('30')
  const [status, setStatus] = useState('')
  const path = seasonUrl(`/api/calendar?reminder=${reminder}`, season)

  async function copyCalendar() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href)
      setStatus('Subscription URL copied.')
    } catch {
      setStatus('Copy unavailable. Use the download link instead.')
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex-1 min-w-48"><h3 className="flex items-center gap-2 font-semibold text-white"><CalendarPlus size={17} aria-hidden="true" />Add to your calendar</h3><p className="text-xs text-ink-muted mt-1">Export the season or subscribe to updates. Reminders apply to sessions with confirmed times.</p></div>
      <div className="flex flex-col gap-1"><label htmlFor="calendar-reminder" className="text-xs text-ink-muted">Reminder</label><select id="calendar-reminder" value={reminder} onChange={event => { setReminder(event.target.value); setStatus('') }} className="bg-surface border border-white/15 rounded-lg text-white px-3 py-2 text-sm"><option value="0">None</option><option value="15">15 min before</option><option value="30">30 min before</option><option value="60">1 hour before</option></select></div>
      <a href={path} download={`pit-wall-${season}.ics`} className="rounded-lg bg-accent/10 border border-accent/50 px-4 py-2 text-sm text-accent font-semibold">Download .ics</a>
      <button type="button" onClick={copyCalendar} className="flex gap-2 items-center rounded-lg border border-white/20 px-4 py-2 text-sm text-white"><Copy size={15} aria-hidden="true" />Copy subscription URL</button>
      {status && <p role="status" className="w-full text-xs text-ink-muted">{status}</p>}
    </div>
  )
}
