'use client'

import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { currentSeason } from './season'

const useSeasonPreference = create<{ selected: number | null; select: (year: number | null) => void }>(set => ({
  selected: null,
  select: selected => set({ selected }),
}))

function subscribe(listener: () => void) {
  const timer = setInterval(listener, 60_000)
  window.addEventListener('focus', listener)
  return () => {
    clearInterval(timer)
    window.removeEventListener('focus', listener)
  }
}

export function useSeason() {
  const current = useSyncExternalStore(subscribe, currentSeason, currentSeason)
  const { selected, select } = useSeasonPreference()
  return { season: selected ?? current, current, selected, select }
}
