'use client'

import CountryFlag from '@/components/ui/CountryFlag'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Flag, Trophy, Clock, CalendarDays, Pencil } from 'lucide-react'
import { usePitWallStore } from '@/lib/store'
import { TEAMS, DRIVERS } from '@/lib/teams'

type Section = 'overview' | 'standings' | 'last-race' | 'calendar'

const NAV_ITEMS = [
  { id: 'overview' as Section, label: 'Overview', icon: Flag },
  { id: 'standings' as Section, label: 'Standings', icon: Trophy },
  { id: 'last-race' as Section, label: 'Last Race', icon: Clock },
  { id: 'calendar' as Section, label: 'Calendar', icon: CalendarDays },
]

interface SidebarProps {
  activeSection: Section
  onNavigate: (section: Section) => void
}

export default function Sidebar({ activeSection, onNavigate }: SidebarProps) {
  const { userName, driverCode, teamId, accentColour } = usePitWallStore()
  const team = TEAMS[teamId]
  const driver = DRIVERS.find(d => d.code === driverCode)

  return (
    <aside
      className="w-56 flex-none flex flex-col h-full"
      style={{
        background: '#1E1002',
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Logo */}
      <div className="px-5 pt-6 pb-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-2 mb-0.5">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: accentColour }} />
          <span
            className="text-[10px] tracking-[0.3em] uppercase"
            style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-sans)' }}
          >
            Formula 1
          </span>
        </div>
        <h1
          className="text-2xl text-white leading-tight"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          Pit Wall
        </h1>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeSection === item.id
          return (
            <motion.button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              whileTap={{ scale: 0.97 }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200"
              style={{
                background: isActive ? `${accentColour}18` : 'transparent',
                color: isActive ? accentColour : 'rgba(255,255,255,0.5)',
                borderLeft: isActive ? `2px solid ${accentColour}` : '2px solid transparent',
                fontFamily: 'var(--font-sans)',
              }}
            >
              <Icon size={16} />
              <span className="font-medium">{item.label}</span>
            </motion.button>
          )
        })}
      </nav>

      {/* User identity */}
      <div className="px-4 pb-6" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px' }}>
        {driver && team && (
          <div
            className="rounded-lg p-3 mb-3"
            style={{
              background: `${accentColour}10`,
              border: `1px solid ${accentColour}25`,
            }}
          >
            <div className="flex items-center gap-2 mb-1">
              <CountryFlag code={driver.countryCode} className="w-5" />
              <div>
                <div
                  className="text-[10px] font-bold tracking-widest"
                  style={{ color: accentColour, fontFamily: 'var(--font-sans)' }}
                >
                  {driver.code}
                </div>
                <div className="text-xs text-white font-medium">
                  {driver.firstName} {driver.lastName}
                </div>
              </div>
            </div>
            <div
              className="text-[10px] uppercase tracking-wider"
              style={{ color: 'rgba(255,255,255,0.35)', fontFamily: 'var(--font-sans)' }}
            >
              {team.shortName}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <div
              className="text-xs"
              style={{ color: 'rgba(255,255,255,0.35)', fontFamily: 'var(--font-sans)' }}
            >
              Your wall
            </div>
            <div
              className="text-base"
              style={{ fontFamily: 'var(--font-sans)', color: accentColour }}
            >
              {userName}
            </div>
          </div>
          <Link
            href="/profile"
            className="p-1.5 rounded-md transition-colors"
            style={{ color: 'rgba(255,255,255,0.25)' }}
            title="Edit profile"
          >
            <Pencil size={13} />
          </Link>
        </div>
      </div>
    </aside>
  )
}
