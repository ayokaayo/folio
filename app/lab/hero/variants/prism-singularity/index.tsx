'use client'

import PrismHero from '@/components/hero/prism/PrismHero'
import type { VariantProps } from '../../types'

export default function PrismSingularityVariant({ values, reducedMotion }: VariantProps) {
  return <PrismHero mode="singularity" values={values} reducedMotion={reducedMotion} lab />
}
