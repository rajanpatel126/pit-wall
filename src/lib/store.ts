import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DRIVERS, TEAMS, getAccentColour } from './teams'

interface PitWallState {
  userName: string
  driverCode: string
  teamId: string
  accentColour: string
  onboardingComplete: boolean
  setUserName: (name: string) => void
  setDriver: (code: string, teamId: string, name?: string) => void
  completeOnboarding: () => void
  reset: () => void
}

export const usePitWallStore = create<PitWallState>()(
  persist(
    (set) => ({
      userName: '',
      driverCode: '',
      teamId: '',
      accentColour: '#E30118',
      onboardingComplete: false,

      setUserName: (name) => set({ userName: name.trim().slice(0, 24) }),

      setDriver: (code, teamId, name) => {
        if (!DRIVERS.some(driver => driver.code === code && driver.teamId === teamId)) return
        const userName = name?.trim().slice(0, 24)
        if (name !== undefined && !userName) return
        set({
          ...(userName ? { userName } : {}),
          driverCode: code,
          teamId,
          accentColour: getAccentColour(teamId),
        })
      },

      completeOnboarding: () => set(state => ({ onboardingComplete: Boolean(state.userName && state.driverCode && state.teamId) })),

      reset: () =>
        set({
          userName: '',
          driverCode: '',
          teamId: '',
          accentColour: '#E30118',
          onboardingComplete: false,
        }),
    }),
    {
      name: 'pit-wall-profile',
      merge: (persisted, current) => {
        if (!persisted || typeof persisted !== 'object') return current
        const saved = persisted as Partial<PitWallState>
        const userName = typeof saved.userName === 'string' ? saved.userName.trim().slice(0, 24) : ''
        const driverCode = typeof saved.driverCode === 'string' && DRIVERS.some(driver => driver.code === saved.driverCode) ? saved.driverCode : ''
        const teamId = typeof saved.teamId === 'string' && Object.hasOwn(TEAMS, saved.teamId) ? saved.teamId : ''
        return { ...current, userName, driverCode, teamId, accentColour: getAccentColour(teamId), onboardingComplete: saved.onboardingComplete === true && Boolean(userName && driverCode && teamId) }
      },
    }
  )
)
