export type ThemePreference = 'system' | 'light' | 'dark'
export const THEME_KEY = 'folio-theme'
const CHANGE = 'folio-theme-change'

function preference(value: string | null | undefined): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system'
}

// Inline in <head>: resolve the saved choice before body paint, independently of hydration.
// Storage may be blocked; the OS preference still works in that case.
export const THEME_BOOT = `(()=>{let p='system';try{const v=localStorage.getItem('${THEME_KEY}');if(v==='light'||v==='dark')p=v}catch{}const r=document.documentElement;r.dataset.themePreference=p;r.dataset.theme=p==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p})()`

export function getThemePreference(): ThemePreference {
  return preference(document.documentElement.dataset.themePreference)
}

export function getResolvedTheme(): 'light' | 'dark' {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function applyTheme(p: ThemePreference) {
  const root = document.documentElement
  const resolved = p === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : p
  if (root.dataset.themePreference !== p) root.dataset.themePreference = p
  if (root.dataset.theme !== resolved) root.dataset.theme = resolved
}

export function setThemePreference(p: ThemePreference) {
  applyTheme(p)
  try {
    if (p === 'system') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, p)
  } catch { /* The in-memory choice still applies when storage is unavailable. */ }
  window.dispatchEvent(new Event(CHANGE))
}

export function subscribeTheme(onChange: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const syncPersisted = () => {
    let p = getThemePreference()
    try { p = preference(localStorage.getItem(THEME_KEY)) } catch { /* Retain this tab's in-memory choice. */ }
    applyTheme(p)
    onChange()
  }
  const syncSystem = () => {
    applyTheme(getThemePreference())
    onChange()
  }
  const syncStorage = (event: StorageEvent) => {
    if (event.key !== THEME_KEY && event.key !== null) return
    try { if (event.storageArea !== localStorage) return } catch { return }
    // Events can arrive after a newer write; storage holds the current choice.
    syncPersisted()
  }
  // Another tab may have changed storage between the boot script and hydration.
  syncPersisted()
  media.addEventListener('change', syncSystem)
  window.addEventListener(CHANGE, onChange)
  window.addEventListener('storage', syncStorage)
  return () => {
    media.removeEventListener('change', syncSystem)
    window.removeEventListener(CHANGE, onChange)
    window.removeEventListener('storage', syncStorage)
  }
}
