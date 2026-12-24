'use client'

import { useEffect, useState } from 'react'

function pad(n: number) {
  return String(n).padStart(2, '0')
}

interface CountdownProps {
  targetDate: string
  compact?: boolean
}

export default function Countdown({ targetDate, compact }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; mins: number; secs: number } | null>(null)

  useEffect(() => {
    const calc = () => {
      const diff = new Date(targetDate).getTime() - Date.now()
      if (diff <= 0) return setTimeLeft({ days: 0, hours: 0, mins: 0, secs: 0 })
      const days = Math.floor(diff / 86400000)
      const hours = Math.floor((diff % 86400000) / 3600000)
      const mins = Math.floor((diff % 3600000) / 60000)
      const secs = Math.floor((diff % 60000) / 1000)
      setTimeLeft({ days, hours, mins, secs })
    }
    calc()
    const id = setInterval(calc, 1000)
    return () => clearInterval(id)
  }, [targetDate])

  if (!timeLeft) return <p className="text-sm text-ink-muted">Calculating countdown…</p>
  if (Object.values(timeLeft).every(value => value === 0)) return <p className="text-sm text-ink-secondary">Scheduled start passed</p>

  const units = [
    { label: 'Days', value: pad(timeLeft.days) },
    { label: 'Hours', value: pad(timeLeft.hours) },
    { label: 'Mins', value: pad(timeLeft.mins) },
    { label: 'Secs', value: pad(timeLeft.secs) },
  ]

  const num = compact
    ? 'text-[clamp(1.25rem,4vw,1.875rem)] font-bold leading-none tabular-nums text-accent font-mono'
    : 'text-[clamp(1.75rem,6vw,4.5rem)] font-bold leading-none tabular-nums text-accent font-mono'
  const colon = compact
    ? 'text-[clamp(1.25rem,4vw,1.875rem)] font-mono leading-none text-ink-muted'
    : 'text-[clamp(1.75rem,6vw,4.5rem)] font-mono leading-none text-ink-muted'
  const lbl = compact
    ? 'text-[9px] uppercase tracking-widest mt-1 text-ink-muted font-cb'
    : 'text-xs uppercase tracking-widest mt-2 text-ink-muted font-cb'

  return (
    <div className={`flex max-w-full items-start ${compact ? 'gap-1' : 'gap-1.5 md:gap-3'}`}>
      {units.map(({ label, value }, i) => (
        <div key={label} className={`flex items-start ${compact ? 'gap-1' : 'gap-1.5 md:gap-3'}`}>
          <div className="text-center">
            <div className={num}>
              {value}
            </div>
            <div className={lbl}>{label}</div>
          </div>
          {i < units.length - 1 && <div className={colon}>:</div>}
        </div>
      ))}
    </div>
  )
}
