import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TEAMS, getAccentColour } from './teams'

interface PitWallState {
  userName: string
  driverCode: string
  teamId: string
  accentColour: string
  onboardingComplete: boolean
  setUserName: (name: string) => void
  setDriver: (code: string, teamId: string) => void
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

      setUserName: (name) => set({ userName: name }),

      setDriver: (code, teamId) =>
        set({
          driverCode: code,
          teamId,
          accentColour: getAccentColour(teamId),
        }),

      completeOnboarding: () => set({ onboardingComplete: true }),

      reset: () =>
        set({
          userName: '',
          driverCode: '',
          teamId: '',
          accentColour: '#E30118',
          onboardingComplete: false,
        }),
    }),
    { name: 'pit-wall-profile' }
  )
)
