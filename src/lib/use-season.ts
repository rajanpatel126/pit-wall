'use client'

import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import useSWR from 'swr'
import { automaticSeason, seasonFinished, seasonUrl } from './season'
import { fetchJson } from './api-client'
import type { ScheduleResponse } from '@/types/jolpica'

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
  const today = useSyncExternalStore(subscribe, utcDate, utcDate)
  const current = Number(today.slice(0, 4))
  const { selected, select } = useSeasonPreference()
  const { data: currentSchedule } = useSWR(seasonUrl('/api/schedule', current), fetchJson<ScheduleResponse>, { refreshInterval: 600_000, errorRetryCount: 1 })
  const completed = seasonFinished(currentSchedule?.races ?? [], today)
  const { data: nextSchedule } = useSWR(completed ? seasonUrl('/api/schedule', current + 1) : null, fetchJson<ScheduleResponse>, { refreshInterval: 600_000, errorRetryCount: 1 })
  const automatic = automaticSeason(current, completed, Boolean(nextSchedule?.races.length))
  return { season: selected ?? automatic, current, automatic, selected, select, today }
}

export function useStatisticsSeason() {
  const { season, current, today } = useSeason()
  const { data: schedule } = useSWR(season === current ? seasonUrl('/api/schedule', season) : null, fetchJson<ScheduleResponse>, { refreshInterval: 600_000, errorRetryCount: 1 })
  const upcoming = season > current || Boolean(season === current && schedule?.races.length && schedule.races.every(race => race.date > today))
  return { season: upcoming ? season - 1 : season, selectedSeason: season, upcoming }
}

function utcDate(): string { return new Date().toISOString().slice(0, 10) }
