'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { titleCase } from '@/lib/utils'

const TYPED_KEY = 'pit-wall-hero-typed'
const L1_SPEED = 55 // ms per char, line 1 (name)
const L2_SPEED = 45 // ms per char, line 2 ("Pit Wall")
const LINE_GAP = 320 // pause before caret drops to line 2

type Phase = 'l1' | 'l2' | 'done'

export default function HeroName({
  userName,
  accentColour,
}: {
  userName: string
  accentColour: string
}) {
  const reduce = useReducedMotion()
  const line1 = `${titleCase(userName)}'s`
  const characters = Array.from(line1)
  const line2 = 'Pit Wall'

  const [n1, setN1] = useState(0)
  const [n2, setN2] = useState(0)
  const [phase, setPhase] = useState<Phase>('l1')
  const [live, setLive] = useState(false) // true only while actively typing this mount
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let i = 0
    let j = 0
    const nameLength = Array.from(line1).length

    const typeL2 = () => {
      if (j <= line2.length) {
        setN2(j)
        j++
        timer.current = setTimeout(typeL2, L2_SPEED)
      } else {
        setPhase('done')
        try { localStorage.setItem(TYPED_KEY, '1') } catch { /* browser storage may be unavailable */ }
      }
    }

    const typeL1 = () => {
      if (i <= nameLength) {
        setN1(i)
        i++
        timer.current = setTimeout(typeL1, L1_SPEED)
      } else {
        setPhase('l2')
        timer.current = setTimeout(typeL2, LINE_GAP)
      }
    }

    timer.current = setTimeout(() => {
      let alreadyTyped = false
      try { alreadyTyped = Boolean(localStorage.getItem(TYPED_KEY)) } catch { /* browser storage may be unavailable */ }
      if (alreadyTyped || reduce) {
        setN1(nameLength)
        setN2(line2.length)
        setPhase('done')
        setLive(false)
        return
      }
      setLive(true)
      typeL1()
    }, 0)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [reduce, line1, line2])

  const lineSize = 'text-[clamp(3rem,9vw,9rem)] leading-[1.2] min-h-[1.2em] block'
  const nameSize = 'text-[clamp(2.5rem,8vw,8rem)] leading-[1.2] min-h-[1.2em] block'

  return (
    <div>
      <h1 className="m-0 p-0 leading-none" aria-label={`${line1} ${line2}`}>
        {/* Line 1 — the name, widely tracked, script face */}
        <span
          className={`${nameSize} font-script text-accent tracking-[0.06em] md:tracking-[0.14em] whitespace-normal [overflow-wrap:anywhere]`}
          style={{ textShadow: `0 0 60px ${accentColour}44` }}
        >
          {characters.slice(0, n1).join('')}
          {live && phase === 'l1' && <span className="caret h-[0.82em]" />}
        </span>

        {/* Line 2 — the brand, Kind Avenue */}
        <span className={`${lineSize} font-kind text-white mt-1 md:mt-2`}>
          {line2.slice(0, n2)}
          {live && phase !== 'l1' && (
            <motion.span
              className="caret h-[0.82em]"
              initial={{ opacity: 1 }}
              animate={phase === 'done' ? { opacity: 0 } : { opacity: 1 }}
              transition={phase === 'done' ? { delay: 1.1, duration: 0.5 } : undefined}
            />
          )}
        </span>
      </h1>

      <motion.div
        className="mt-4 h-1 w-full bg-accent rounded-full origin-left"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: phase === 'done' ? 1 : 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  )
}
