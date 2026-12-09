'use client'

import { useSyncExternalStore } from 'react'
import { getServerThemePreference, getThemePreference, setThemePreference, subscribeTheme, type ThemePreference } from '@/lib/theme'

export default function ThemeSelector() {
  const theme = useSyncExternalStore(subscribeTheme, getThemePreference, getServerThemePreference)
  return (
    <div className="relative pointer-events-auto shrink-0">
      <svg className="absolute z-10 left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-secondary pointer-events-none" viewBox="0 0 16 16" aria-hidden>
        <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" />
        <path d="M8 2.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" />
      </svg>
      <select
        aria-label="Colour theme"
        value={theme}
        onChange={event => setThemePreference(event.target.value as ThemePreference)}
        className="appearance-none min-h-11 w-[116px] pl-9 pr-6 rounded-full border border-border-subtle bg-bg-primary/85 backdrop-blur-md text-text-primary font-mono text-[11px] uppercase tracking-[0.04em] cursor-pointer hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      <svg className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-text-secondary pointer-events-none" viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden>
        <path d="m3 4.5 3 3 3-3" />
      </svg>
    </div>
  )
}
