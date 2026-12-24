'use client'

import { Moon, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { themeKey } from '@/lib/theme'

const themeEvent = 'pit-wall-theme-change'

function getTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function subscribe(update: () => void) {
  const sync = (event: StorageEvent) => {
    if (event.key !== themeKey && event.key !== null) return
    document.documentElement.dataset.theme = event.newValue === 'light' ? 'light' : 'dark'
    update()
  }
  window.addEventListener('storage', sync)
  window.addEventListener(themeEvent, update)
  return () => {
    window.removeEventListener('storage', sync)
    window.removeEventListener(themeEvent, update)
  }
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => 'dark')
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`
  return (
    <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={() => {
      document.documentElement.dataset.theme = next
      try { localStorage.setItem(themeKey, next) } catch { /* The current page can still change theme. */ }
      window.dispatchEvent(new Event(themeEvent))
    }}>
      {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  )
}
