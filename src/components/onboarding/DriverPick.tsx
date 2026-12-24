'use client'

import { teamText } from '@/lib/theme'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { selectableDrivers, TEAMS } from '@/lib/teams'
import { useSeason } from '@/lib/use-season'

interface DriverPickProps {
  onComplete: (driverCode: string, teamId: string) => void
}

export default function DriverPick({ onComplete }: DriverPickProps) {
  const reduce = useReducedMotion()
  const { automatic } = useSeason()
  const drivers = selectableDrivers(automatic)
  const [hovered, setHovered] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const selectedDriver = drivers.find(driver => driver.code === selected)

  const hoveredDriver = drivers.find(d => d.code === (hovered ?? selected))
  const hoveredTeam = hoveredDriver ? TEAMS[hoveredDriver.teamId] : null

  const handleConfirm = () => {
    if (!selected) return
    if (selectedDriver) onComplete(selectedDriver.code, selectedDriver.teamId)
  }

  return (
    <motion.div
      className="fixed inset-0 flex flex-col overflow-hidden bg-canvas"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduce ? undefined : { opacity: 0, x: -40 }}
      transition={{ duration: 0.4 }}
    >
      {/* Header */}
      <div className="flex-none pt-10 pb-6 px-6 md:px-12 text-center">
        <p className="text-xs tracking-[0.3em] uppercase mb-4 text-ink-muted font-cb">
          02 / 02 · The Driver
        </p>
        <h2 className="text-5xl md:text-6xl font-bold text-white leading-tight font-kind">
          Pick your{' '}
          <em className="not-italic font-script text-brand">driver</em>
        </h2>
        <p className="mt-3 text-sm text-ink-muted font-cb">
          Your favorite driver is highlighted in standings and race results.
        </p>
      </div>

      {/* Driver posters */}
      <div className="flex-1 overflow-y-auto px-4 md:px-10 pb-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 max-w-6xl mx-auto">
          {drivers.map((driver, i) => {
            const team = TEAMS[driver.teamId]
            const p = team.primary
            const isSelected = selected === driver.code
            const isHovered = hovered === driver.code

            return (
              <motion.button
                key={driver.code}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025, duration: 0.3 }}
                whileHover={reduce ? undefined : { y: -5 }}
                whileTap={reduce ? undefined : { scale: 0.97 }}
                onClick={() => setSelected(driver.code)}
                aria-pressed={isSelected}
                onMouseEnter={() => setHovered(driver.code)}
                onMouseLeave={() => setHovered(null)}
                className="group relative h-44 rounded-xl overflow-hidden text-left cursor-pointer"
                style={{
                  background: isSelected
                    ? `linear-gradient(155deg, ${p}55, ${p}12 55%, rgba(255,255,255,0.02))`
                    : `linear-gradient(155deg, ${p}1c, rgba(255,255,255,0.02))`,
                  boxShadow: isSelected
                    ? `inset 0 0 0 1.5px ${p}, 0 0 30px ${p}66`
                    : isHovered
                    ? `0 10px 30px ${p}33`
                    : 'inset 0 0 0 1px rgba(255,255,255,0.06)',
                }}
              >
                {/* Racing stripe */}
                <span className="absolute left-0 top-0 bottom-0 w-1.5" style={{ background: p }} />

                {/* Hover sheen */}
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: `linear-gradient(155deg, ${p}30, transparent 55%)` }}
                />

                {/* Giant number watermark */}
                <span
                  className="absolute -right-3 -bottom-8 font-kind font-black leading-none select-none pointer-events-none transition-all duration-300"
                  style={{
                    fontSize: '8rem',
                    color: p,
                    opacity: isSelected ? 0.6 : isHovered ? 0.3 : 0.16,
                  }}
                >
                  {driver.number}
                </span>

                {/* Content */}
                <div className="absolute inset-0 p-4 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <span
                      className="text-[11px] font-bold tracking-widest font-cb px-2 py-0.5 rounded"
                      style={{ background: 'var(--surface)', color: teamText(p) }}
                    >
                      {driver.code}
                    </span>
                    {isSelected ? (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ background: "var(--brand)" }}
                      >
                        <Check size={13} color="var(--brand-ink)" strokeWidth={3} />
                      </motion.span>
                    ) : (
                      <span className="text-lg leading-none opacity-80">{driver.flag}</span>
                    )}
                  </div>

                  <div className="relative z-[1]">
                    <div className="text-xs text-ink-muted font-cb leading-none mb-1">
                      {driver.firstName}
                    </div>
                    <div className="text-2xl font-bold text-white leading-[0.95]">
                      {driver.lastName}
                    </div>
                    <div
                      className="text-[10px] mt-2 uppercase tracking-[0.15em] font-cb font-semibold"
                      style={{ color: teamText(p) }}
                    >
                      {team.shortName}
                    </div>
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Hover preview bar */}
      <div className="flex-none h-12 flex items-center px-6 md:px-12 border-t border-white/[0.06]">
        <AnimatePresence mode="wait">
          {hoveredDriver && hoveredTeam ? (
            <motion.p
              key={hoveredDriver.code}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="text-xs text-ink-muted font-cb"
            >
              <span style={{ color: hoveredTeam.primary }}>● </span>
              {hoveredDriver.flag} &nbsp;
              <strong className="text-white">
                {hoveredDriver.firstName} {hoveredDriver.lastName}
              </strong>
              &nbsp;·&nbsp;{hoveredDriver.tagline}
            </motion.p>
          ) : (
            <motion.p
              key="default"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-xs text-ink-muted font-cb"
            >
              Select a driver to continue
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Confirm button */}
      <div className="flex-none px-6 md:px-12 pb-8 pt-3">
        <motion.button
          onClick={handleConfirm}
          disabled={!selectedDriver}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-3 py-4 rounded-lg text-sm font-medium tracking-widest uppercase transition-all duration-300 disabled:cursor-not-allowed bg-brand text-brand-ink disabled:bg-surface-raised disabled:text-ink-muted font-cb"
          whileTap={selected ? { scale: 0.98 } : {}}
        >
          Confirm driver ›
        </motion.button>
      </div>
    </motion.div>
  )
}
