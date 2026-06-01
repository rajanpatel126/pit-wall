'use client'

import { useEffect, useState } from 'react'
import { usePitWallStore } from '@/lib/store'

function pad(n: number) {
  return String(n).padStart(2, '0')
}

interface CountdownProps {
  targetDate: string
}

export default function Countdown({ targetDate }: CountdownProps) {
  const { accentColour } = usePitWallStore()
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 })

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

  const units = [
    { label: 'Days', value: pad(timeLeft.days) },
    { label: 'Hours', value: pad(timeLeft.hours) },
    { label: 'Mins', value: pad(timeLeft.mins) },
    { label: 'Secs', value: pad(timeLeft.secs) },
  ]

  return (
    <div className="flex items-start gap-2 md:gap-3">
      {units.map(({ label, value }, i) => (
        <div key={label} className="flex items-start gap-2 md:gap-3">
          <div className="text-center">
            <div
              className="text-5xl md:text-7xl font-black leading-none tabular-nums text-accent font-kind"
              style={{ textShadow: `0 0 28px ${accentColour}77` }}
            >
              {value}
            </div>
            <div className="text-xs uppercase tracking-widest mt-2 text-white/40 font-cb">
              {label}
            </div>
          </div>
          {i < units.length - 1 && (
            <div className="text-5xl md:text-7xl font-black leading-none text-accent/50 font-kind">
              :
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
