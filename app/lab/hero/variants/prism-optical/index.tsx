'use client'

import PrismHero from '@/components/hero/prism/PrismHero'
import type { VariantProps } from '../../types'

export default function PrismOpticalVariant({ values, reducedMotion }: VariantProps) {
  return <PrismHero mode="optical" values={values} reducedMotion={reducedMotion} lab />
}
