'use client'

import { useEffect, useMemo, useSyncExternalStore } from 'react'
import useSWR from 'swr'
import { fetchJson } from './api-client'
import { localCall, type CallHistory } from './call-client'
import { chronologicalMoments } from './race-moments'
import { usePitWallStore } from './store'
import { weekMs, weeklyCall } from './weekly-call'

const pins = new Map<string, string>()
const currentWeek = () => Math.floor(Date.now() / weekMs)
const localSnapshot = () => chronologicalMoments.map(item => localCall(item.slug) ?? '-').join('')

function subscribe(update: () => void) {
  const timer = window.setInterval(update, 30_000)
  window.addEventListener('focus', update)
  window.addEventListener('storage', update)
  return () => {
    window.clearInterval(timer)
    window.removeEventListener('focus', update)
    window.removeEventListener('storage', update)
  }
}

export function useCallHistory(enabled = true) {
  return useSWR(enabled ? '/api/calls' : null, fetchJson<CallHistory>, { errorRetryCount: 1 })
}

export function savedCall(slug: string, data: CallHistory | undefined, local?: number) {
  const saved = data?.history.find(entry => entry.slug === slug)
  return {
    choice: saved?.choice ?? (data?.signedIn ? undefined : local),
    time: saved?.answered_at,
    challenge: saved?.challenge,
  }
}

export function useWeeklyCalls() {
  const { data, error } = useCallHistory()
  const driver = usePitWallStore(state => state.driverCode)
  const week = useSyncExternalStore(subscribe, currentWeek, () => -1)
  const local = useSyncExternalStore(subscribe, localSnapshot, () => '')
  const key = 'pit-wall-weekly:' + driver
  const ready = week >= 0 && Boolean(data || error)
  const calls = useMemo(() => chronologicalMoments.map((item, index) => ({
    item, ...savedCall(item.slug, data, ready && (local[index] === '0' || local[index] === '1') ? Number(local[index]) : undefined),
  })), [data, ready, local])
  const weekly = useMemo(() => {
    if (!ready) return undefined
    let pin = pins.get(key)
    try { pin = localStorage.getItem(key) ?? pin } catch { /* Private browsing */ }
    const slug = pin?.startsWith(week + ':') ? pin.slice(String(week).length + 1) : undefined
    const pinned = calls.find(call => call.item.slug === slug)
    const current = pinned?.choice !== undefined && (!data?.signedIn ||
      (pinned.time && Math.floor(Date.parse(pinned.time) / weekMs) === week))
    return weeklyCall(calls, driver, week, current ? slug : undefined)
  }, [calls, data, driver, key, ready, week])

  useEffect(() => {
    if (!weekly) return
    const value = week + ':' + weekly.item.slug
    pins.set(key, value)
    try { localStorage.setItem(key, value) } catch { /* Keep the in-memory selection */ }
  }, [key, week, weekly])

  return { data, error, calls, weekly }
}
