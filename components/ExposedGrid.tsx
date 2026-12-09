import type { CSSProperties, ReactNode } from 'react'
import { REVEAL } from '@/lib/reveal'

export const GRID_GAP = 16

interface ExposedGridProps {
  showColumns?: boolean
  showBaseline?: boolean
  opacity?: number
  position?: 'fixed' | 'absolute'
  zIndex?: number
  showLabels?: boolean
}

/** Static, decorative column guides that follow the page's theme and lattice. */
export default function ExposedGrid({
  showColumns = true,
  showBaseline = false,
  opacity = 0.5,
  position = 'absolute',
  zIndex = 0,
  showLabels = true,
}: ExposedGridProps) {
  return (
    <div
      data-exposed-grid
      aria-hidden="true"
      className={`${position === 'fixed' ? 'fixed' : 'absolute'} inset-0 pointer-events-none select-none overflow-hidden`}
      style={{ zIndex }}
    >
      {showColumns && (
        <div className="lattice h-full" style={{ display: 'flex', gap: `${GRID_GAP}px` }}>
          {Array.from({ length: 12 }, (_, i) => (
            <div
              key={i}
              className={`relative h-full ${i >= 6 ? 'hidden lg:block' : i >= 4 ? 'hidden sm:block' : ''}`}
              style={{ flex: '1 1 0%' }}
            >
              <div
                className="absolute left-0 top-0 bottom-0 w-px"
                style={{ background: 'var(--border-subtle)', opacity }}
              />
              <div
                className="absolute -right-px top-0 bottom-0 w-px"
                style={{ background: 'var(--border-subtle)', opacity }}
              />
              {showLabels && (
                <span
                  className="absolute top-2 left-2 font-mono text-[10px]"
                  style={{ color: 'var(--text-tertiary)', opacity: opacity * 0.5 }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      {showBaseline && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `repeating-linear-gradient(to bottom, transparent, transparent 3px, rgb(var(--accent-rgb) / ${opacity * 0.3}) 3px, rgb(var(--accent-rgb) / ${opacity * 0.3}) 4px)`,
          }}
        />
      )}
    </div>
  )
}

// Helper component to create grid-aligned layouts
interface GridRowProps {
  children: ReactNode
  className?: string
  style?: CSSProperties
  /** Settle into place on scroll (lib/reveal.ts) */
  reveal?: boolean
}

export function GridRow({ children, className = '', style, reveal = false }: GridRowProps) {
  return (
    <div
      className={`lattice ${className}`}
      {...(reveal ? REVEAL : {})}
      style={{
        display: 'flex',
        gap: `${GRID_GAP}px`,
        ...style,
      }}
    >
      {children}
    </div>
  )
}
