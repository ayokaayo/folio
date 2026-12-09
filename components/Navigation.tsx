'use client'

/**
 * Navigation: MONO EDITION
 *
 * - Height: 80px, bar-less over dark heroes so the full-bleed WebGL field stays uncovered
 * - On scroll: desktop links float inside a discreet smoked-glass pill
 *   (no solid opaque bar chopping off the top of the viewport)
 * - Mobile menu: nocturnal smoked-glass drawer with editorial hairline-divided links
 */

import Link from 'next/link'
import ImageWithLoader from './ImageWithLoader'
import { usePathname } from 'next/navigation'
import { useState, useEffect, useCallback, useRef } from 'react'
import { NAV_ITEMS } from '@/lib/constants'
import ThemeSelector from './ThemeSelector'

const X_CENTER = '12px 12px'

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <svg
      className="w-5 h-5 transition-colors duration-200 text-text-secondary group-hover:text-text-primary"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <line
        x1="4"
        y1="7"
        x2="20"
        y2="7"
        className="transition-transform duration-300 ease-out"
        style={{
          transformOrigin: X_CENTER,
          transform: open ? 'rotate(45deg) translateY(5px)' : 'rotate(0deg) translateY(0px)',
        }}
      />
      <line
        x1="4"
        y1="12"
        x2="20"
        y2="12"
        className="transition-opacity duration-200 ease-out"
        style={{ opacity: open ? 0 : 1 }}
      />
      <line
        x1="4"
        y1="17"
        x2="20"
        y2="17"
        className="transition-transform duration-300 ease-out"
        style={{
          transformOrigin: X_CENTER,
          transform: open ? 'rotate(-45deg) translateY(-5px)' : 'rotate(0deg) translateY(0px)',
        }}
      />
    </svg>
  )
}

export default function Navigation() {
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [linkFocus, setLinkFocus] = useState(false)
  const [overDarkHero, setOverDarkHero] = useState(pathname === '/')
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeMobileMenu = useCallback(() => {
    // Move focus out before hiding the drawer from assistive technology.
    menuButtonRef.current?.focus({ preventScroll: true })
    setIsMobileMenuOpen(false)
  }, [])
  const syncSurface = useCallback(() => {
    setScrolled(window.scrollY > 12)
    const hero = document.querySelector<HTMLElement>('[data-dark-hero]')
    setOverDarkHero(Boolean(hero && hero.getBoundingClientRect().bottom > 44))
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncSurface()
    window.addEventListener('scroll', syncSurface, { passive: true })
    window.addEventListener('resize', syncSurface, { passive: true })
    const observer = new MutationObserver(syncSurface)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-hero-theme'] })
    return () => {
      window.removeEventListener('scroll', syncSurface)
      window.removeEventListener('resize', syncSurface)
      observer.disconnect()
    }
  }, [pathname, syncSurface])

  const onHome = pathname === '/'
  const showDesktopLinks = !onHome || scrolled || linkFocus || isMobileMenuOpen
  const showFloatingPill = scrolled || (onHome && linkFocus)

  // Close mobile menu on ESC key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        closeMobileMenu()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isMobileMenuOpen, closeMobileMenu])

  // Close mobile menu on route change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMobileMenuOpen(false)
  }, [pathname])

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileMenuOpen])

  return (
    <div className="site-navigation" data-dark-surface={overDarkHero || undefined}>
      <nav
        className="fixed top-0 left-0 right-0 z-50 pointer-events-none"
        style={{ height: '80px' }}
      >
        <div className="lattice h-full relative">
          <div className="flex items-center justify-between h-full">
            {/* Avatar */}
            <Link
              href="/"
              className="pointer-events-auto flex items-center gap-3 group"
              aria-label="Miguel Angelo home"
            >
              <div
                className="w-10 h-10 rounded-full overflow-hidden border-2 border-border-subtle group-hover:border-accent transition-all duration-300 relative"
                style={{ boxShadow: overDarkHero ? '0 4px 16px rgba(0,0,0,0.35)' : scrolled ? '0 2px 10px rgba(42,42,44,0.08)' : undefined }}
              >
                <ImageWithLoader
                  src="/cv/MAF.jpg"
                  alt="Miguel Angelo"
                  width={40}
                  height={40}
                  objectFit="cover"
                  className="grayscale group-hover:grayscale-0 transition-all duration-200"
                  containerClassName="bg-bg-grid"
                />
              </div>
            </Link>

            <div className="flex items-center gap-3 md:gap-6">
              {/* Desktop links and theme selection share the same surface treatment. */}
              <div
                className={`hidden md:flex items-center gap-8 transition-all duration-300 rounded-full ${
                  showDesktopLinks ? 'pointer-events-auto opacity-100 translate-y-0' : 'pointer-events-none opacity-0 -translate-y-1'
                } ${
                  showFloatingPill
                    ? 'px-6 py-2.5 bg-bg-primary/80 backdrop-blur-md border border-border-subtle shadow-[0_8px_28px_rgba(0,0,0,0.32)]'
                    : 'px-1 py-2 border border-transparent'
                }`}
                onFocus={() => setLinkFocus(true)}
                onBlur={e => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setLinkFocus(false)
                }}
              >
                {NAV_ITEMS.map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group relative font-mono text-label font-medium uppercase tracking-[0.08em] transition-colors duration-200 ${
                        isActive ? 'text-text-primary' : 'text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {item.name}
                      <span
                        className={`absolute left-0 right-0 h-0.5 transition-transform duration-200 origin-left bg-accent ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                        style={{ bottom: '-6px' }}
                      />
                    </Link>
                  )
                })}
              </div>

              <ThemeSelector />

              {/* Mobile: hamburger / close button — subtle circular pill on scroll, never a full bar */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`md:hidden pointer-events-auto group relative z-[60] flex items-center justify-center w-11 h-11 -mr-1.5 rounded-full cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent touch-manipulation ${
                  scrolled && !isMobileMenuOpen
                    ? 'bg-bg-primary/80 backdrop-blur-md border border-border-subtle shadow-[0_6px_20px_rgba(0,0,0,0.3)]'
                    : 'border border-transparent'
                }`}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-nav-panel"
              >
                <span className="pointer-events-none">
                  <HamburgerIcon open={isMobileMenuOpen} />
                </span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile menu: the same dark glass across every page and scroll position. */}
      <div
        id="mobile-nav-panel"
        onClick={e => {
          if (e.target === e.currentTarget) closeMobileMenu()
        }}
        className="fixed inset-0 z-40 md:hidden transition-[opacity,transform] duration-300 ease-out flex flex-col justify-between pt-24 pb-10 text-text-primary"
        style={{
          background: 'linear-gradient(180deg, rgb(var(--bg-primary-rgb) / 0.88) 0%, rgb(var(--bg-primary-rgb) / 0.94) 62%, rgb(var(--bg-primary-rgb) / 0.98) 100%)',
          backdropFilter: 'blur(22px)',
          WebkitBackdropFilter: 'blur(22px)',
          opacity: isMobileMenuOpen ? 1 : 0,
          visibility: isMobileMenuOpen ? 'visible' : 'hidden',
          pointerEvents: isMobileMenuOpen ? 'auto' : 'none',
          transform: isMobileMenuOpen ? 'translateY(0)' : 'translateY(-8px)',
        }}
        aria-hidden={!isMobileMenuOpen}
        inert={!isMobileMenuOpen}
      >
        <div className="lattice">
          <div className="border-t border-border-subtle">
            {NAV_ITEMS.map((item, idx) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={closeMobileMenu}
                  className="group flex items-center justify-between py-5 border-b transition-colors duration-200 focus:outline-none border-border-subtle hover:border-text-primary/30"
                >
                  <div className="flex items-baseline gap-4">
                    <span
                      className="font-mono text-[11px] tabular-nums text-accent"
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-mono text-[18px] uppercase tracking-[0.06em] transition-colors ${
                        isActive ? 'text-accent' : 'text-text-primary group-hover:text-accent'
                      }`}
                    >
                      {item.name}
                    </span>
                  </div>
                  <svg
                    className="w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:translate-x-1 text-text-tertiary group-hover:text-accent"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="lattice">
          <p
            className="font-mono text-[11px] tracking-[0.04em] text-text-tertiary"
          >
            Design Systems · Harnesses · Evals · Audits
          </p>
        </div>
      </div>
    </div>
  )
}
