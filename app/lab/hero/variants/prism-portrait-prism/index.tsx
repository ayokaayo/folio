'use client'

import PrismHero from '@/components/hero/prism/PrismHero'
import { PORTRAIT_PRISM_SETTINGS } from '@/components/hero/prism/settings'
import type { VariantProps } from '../../types'

export default function PrismPortraitHybridVariant({ values, reducedMotion }: VariantProps) {
  return <PrismHero mode="portrait" values={{ ...PORTRAIT_PRISM_SETTINGS, ...values }} reducedMotion={reducedMotion} lab />
}
