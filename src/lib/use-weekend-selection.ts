'use client'

import { create } from 'zustand'

interface WeekendSelection {
  selection: { season: number; round: string } | null
  setSelection: (selection: WeekendSelection['selection']) => void
}

export const useWeekendSelection = create<WeekendSelection>(set => ({
  selection: null,
  setSelection: selection => set({ selection }),
}))
