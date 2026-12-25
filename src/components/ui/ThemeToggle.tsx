'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { useEffect, useSyncExternalStore } from 'react'
import { themeKey, type ThemePreference } from '@/lib/theme'

const themeEvent = 'pit-wall-theme-change'
const icons = { system: Monitor, light: Sun, dark: Moon }

function getPreference(): ThemePreference {
  const saved = document.documentElement.dataset.themePreference
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

function subscribe(update: () => void) {
  window.addEventListener(themeEvent, update)
  return () => window.removeEventListener(themeEvent, update)
}

// Keep the theme current even on pages without a selector.
export function ThemeSync() {
  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: light)')
    const root = document.documentElement
    function apply() {
      const preference = getPreference()
      root.dataset.theme = preference === 'system' ? (system.matches ? 'light' : 'dark') : preference
    }
    function sync(event: StorageEvent) {
      if (event.key !== themeKey && event.key !== null) return
      root.dataset.themePreference = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'system'
      window.dispatchEvent(new Event(themeEvent))
    }
    apply()
    system.addEventListener('change', apply)
    window.addEventListener('storage', sync)
    window.addEventListener(themeEvent, apply)
    return () => {
      system.removeEventListener('change', apply)
      window.removeEventListener('storage', sync)
      window.removeEventListener(themeEvent, apply)
    }
  }, [])
  return null
}

export default function ThemeToggle() {
  const preference = useSyncExternalStore(subscribe, getPreference, () => 'system' as const)
  const Icon = icons[preference]
  return (
    <label className="theme-toggle relative" title={'Color mode: ' + preference}>
      <Icon size={17} aria-hidden="true" />
      <select
        aria-label="Color mode"
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        value={preference}
        onChange={event => {
          const value = event.target.value
          document.documentElement.dataset.themePreference = value
          try { localStorage.setItem(themeKey, value) } catch { /* Keep the in-memory choice. */ }
          window.dispatchEvent(new Event(themeEvent))
        }}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  )
}
