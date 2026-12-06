'use client'

import PrismHero from '@/components/hero/prism/PrismHero'
import type { VariantProps } from '../../types'

export default function PrismPortraitVariant({ values, reducedMotion }: VariantProps) {
  return <PrismHero mode="portrait" values={values} reducedMotion={reducedMotion} lab />
}
