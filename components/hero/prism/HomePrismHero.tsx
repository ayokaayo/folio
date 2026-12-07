'use client'

/**
 * Live home hero: randomly assigns 50/50 on page load between the two selected dark
 * Prism fields — Singularity (Lensing) and Bio / Synthetic (Confluence) — for a
 * cookieless A/B experiment.
 *
 * Supports `?hero=lensing` / `?hero=singularity` and `?hero=bio` / `?hero=confluence`
 * URL overrides for direct previewing without affecting hydration.
 */

import { useEffect, useState } from 'react'
import { track } from '@/lib/analytics'
import PrismHero from './PrismHero'
import SingularityHero from './singularity/SingularityHero'

type HomeVariant = 'singularity' | 'confluence'

function pickVariant(): HomeVariant {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('hero')?.toLowerCase()
    if (param === 'singularity' || param === 'lensing') return 'singularity'
    if (param === 'confluence' || param === 'bio') return 'confluence'
  }
  return Math.random() < 0.5 ? 'singularity' : 'confluence'
}

export default function HomePrismHero() {
  // Stable initial SSR value prevents hydration mismatches; randomized on client mount
  // before the first animation frame paints.
  const [variant, setVariant] = useState<HomeVariant | null>(null)

  useEffect(() => {
    const chosen = pickVariant()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVariant(chosen)
    track('hero_ab_view', { variant: chosen })
  }, [])

  // Singularity is v2 (accretion trail, bursts, hole above the copy on phones); v1 stays in the lab.
  if (variant === 'confluence') return <PrismHero mode="confluence" />
  return <SingularityHero suppressCanvas={variant === null} />
}
