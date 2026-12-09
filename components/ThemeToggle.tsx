'use client'

import { useSyncExternalStore } from 'react'
import { getResolvedTheme, setThemePreference, subscribeTheme } from '@/lib/theme'

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getResolvedTheme, () => 'light')
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setThemePreference(getResolvedTheme() === 'dark' ? 'light' : 'dark')}
      className="theme-toggle pointer-events-auto shrink-0 flex items-center justify-center w-11 h-11 md:w-9 md:h-9 rounded-full text-text-secondary hover:text-text-primary cursor-pointer touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <svg className="theme-icon-sun w-5 h-5 md:w-4 md:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
      </svg>
      <svg className="theme-icon-moon w-5 h-5 md:w-4 md:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
      </svg>
    </button>
  )
}
