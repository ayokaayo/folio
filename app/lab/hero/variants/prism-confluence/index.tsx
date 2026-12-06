'use client'

import PrismHero from '@/components/hero/prism/PrismHero'
import type { VariantProps } from '../../types'

export default function PrismConfluenceVariant({ values, reducedMotion }: VariantProps) {
  return <PrismHero mode="confluence" values={values} reducedMotion={reducedMotion} lab />
}
