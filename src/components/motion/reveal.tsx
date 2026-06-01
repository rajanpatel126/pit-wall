'use client'

import { motion, useReducedMotion, type Variants } from 'framer-motion'
import type { CSSProperties, ReactNode } from 'react'

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/**
 * Scroll-triggered container. Reveals its <RevealItem> children one-by-one
 * the first time it enters the viewport (once, no replay on scroll-up).
 * Honors prefers-reduced-motion (no stagger, plain fade on items).
 */
export function Reveal({
  children,
  className,
  style,
  amount = 0.15,
  stagger = 0.09,
  delayChildren = 0,
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
  amount?: number
  stagger?: number
  delayChildren?: number
}) {
  const reduce = useReducedMotion()
  const container: Variants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: reduce ? 0 : stagger,
        delayChildren: reduce ? 0 : delayChildren,
      },
    },
  }
  return (
    <motion.div
      className={className}
      style={style}
      variants={container}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  )
}

/**
 * A single item inside <Reveal>. Rises + fades + un-blurs into place.
 * Must not set its own initial/animate — the parent orchestrates it.
 */
export function RevealItem({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
}) {
  const reduce = useReducedMotion()
  const variants: Variants = reduce
    ? {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { duration: 0.3 } },
      }
    : {
        hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
        show: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: { duration: 0.6, ease: EASE },
        },
      }
  return (
    <motion.div className={className} style={style} variants={variants}>
      {children}
    </motion.div>
  )
}
