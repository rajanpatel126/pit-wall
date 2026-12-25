'use client'

import CountryFlag from '@/components/ui/CountryFlag'
import { teamText } from '@/lib/theme'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { DRIVERS, selectableDrivers, TEAMS } from '@/lib/teams'
import { useSeason } from '@/lib/use-season'

interface DriverPickProps {
  profile?: { userName: string; driverCode: string }
  onComplete: (driverCode: string, teamId: string, name?: string) => void
}

export default function DriverPick({ onComplete, profile }: DriverPickProps) {
  const reduce = useReducedMotion()
  const { automatic } = useSeason()
  const drivers = selectableDrivers(automatic)
  const [hovered, setHovered] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(profile?.driverCode ?? null)
  const [name, setName] = useState(profile?.userName ?? '')
  const [editingName, setEditingName] = useState(false)
  const selectedDriver = drivers.find(driver => driver.code === selected)
    ?? DRIVERS.find(driver => driver.code === selected && selected === profile?.driverCode)
  const canConfirm = Boolean(selectedDriver && (!profile || name.trim()))

  const hoveredDriver = hovered ? drivers.find(d => d.code === hovered) : selectedDriver
  const hoveredTeam = hoveredDriver ? TEAMS[hoveredDriver.teamId] : null

  const handleConfirm = () => {
    if (canConfirm && selectedDriver) onComplete(selectedDriver.code, selectedDriver.teamId, profile ? name : undefined)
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
      <div className={profile ? 'flex-none px-4 pt-5 pb-4 text-center' : 'flex-none pt-10 pb-6 px-6 md:px-12 text-center'}>
        <p className="text-xs tracking-[0.3em] uppercase mb-4 text-ink-muted">
          {profile ? 'Edit profile' : '02 / 02 · The Driver'}
        </p>
        <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold text-white leading-tight">
          Pick your{' '}
          <em className="not-italic text-brand">driver</em>
        </h2>
        {profile ? (
          <div className="mx-auto mt-3 flex max-w-sm items-center justify-center gap-3 text-sm">
            {editingName ? (
              <>
                <label htmlFor="edit-name" className="sr-only">Your name</label>
                <input id="edit-name" type="text" value={name} maxLength={24} required
                  onChange={event => setName(event.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2"
                  aria-invalid={!name.trim()} />
                <button type="button" className="dashboard-link" onClick={() => {
                  setName(profile.userName)
                  setEditingName(false)
                }}>Undo</button>
              </>
            ) : (
              <>
                <span className="min-w-0 wrap-anywhere text-ink-secondary">{name}</span>
                <button type="button" className="dashboard-link shrink-0" onClick={() => setEditingName(true)}>Change name</button>
              </>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">
            Your favorite driver is highlighted in standings and race results.
          </p>
        )}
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
                  className="absolute -right-3 -bottom-8 font-black leading-none select-none pointer-events-none transition-all duration-300"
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
                      className="text-[11px] font-bold tracking-widest px-2 py-0.5 rounded"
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
                      <CountryFlag code={driver.countryCode} className="w-6" />
                    )}
                  </div>

                  <div className="relative z-[1]">
                    <div className="text-xs text-ink-muted leading-none mb-1">
                      {driver.firstName}
                    </div>
                    <div className="text-lg sm:text-2xl font-bold text-white leading-tight wrap-anywhere">
                      {driver.lastName}
                    </div>
                    <div
                      className="text-[10px] mt-2 uppercase tracking-[0.15em] font-semibold"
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
      <div className="flex-none min-h-12 flex items-center px-6 md:px-12 border-t border-border">
        <AnimatePresence mode="wait">
          {hoveredDriver && hoveredTeam ? (
            <motion.p
              key={hoveredDriver.code}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="text-xs text-ink-muted"
            >
              <span style={{ color: hoveredTeam.primary }}>● </span>
              <CountryFlag code={hoveredDriver.countryCode} className="w-5" /> &nbsp;
              <strong className="text-white">
                {hoveredDriver.firstName} {hoveredDriver.lastName}
              </strong>
              <span className="hidden sm:inline">&nbsp;·&nbsp;{hoveredDriver.tagline}</span>
            </motion.p>
          ) : (
            <motion.p
              key="default"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-xs text-ink-muted"
            >
              Select a driver to continue
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Confirm button */}
      <div className="mx-auto flex w-full max-w-lg flex-none items-center gap-4 px-6 pb-6 pt-3">
        {profile && <Link href="/dashboard" className="dashboard-link">Cancel</Link>}
        <motion.button
          onClick={handleConfirm}
          disabled={!canConfirm}
          className="w-full max-w-md mx-auto flex items-center justify-center gap-3 py-4 rounded-lg text-sm font-medium tracking-widest uppercase transition-all duration-300 disabled:cursor-not-allowed bg-brand text-brand-ink disabled:bg-surface-raised disabled:text-ink-muted"
          whileTap={selected ? { scale: 0.98 } : {}}
        >
          {profile ? 'Save changes' : 'Confirm driver ›'}
        </motion.button>
      </div>
    </motion.div>
  )
}
