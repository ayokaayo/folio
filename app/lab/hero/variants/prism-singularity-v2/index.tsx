'use client'

import SingularityHero from '@/components/hero/prism/singularity/SingularityHero'
import type { VariantProps } from '../../types'

export default function PrismSingularityV2Variant({ values, reducedMotion }: VariantProps) {
  return <SingularityHero values={values} reducedMotion={reducedMotion} lab />
}
