import type { ComponentType } from 'react'
import type { VariantMeta, VariantProps } from './types'
import { meta as current } from './variants/current/meta'
import { meta as wake } from './variants/moire-wake/meta'
import { meta as signalPromo } from './variants/signal-promo/meta'
import { meta as signal } from './variants/signal/meta'
import { meta as prismPortrait } from './variants/prism-portrait/meta'
import { meta as prismPortraitPrism } from './variants/prism-portrait-prism/meta'
import { meta as prismOptical } from './variants/prism-optical/meta'
import { meta as prismSingularity } from './variants/prism-singularity/meta'
import { meta as prismConfluence } from './variants/prism-confluence/meta'
import { meta as prismSingularityV2 } from './variants/prism-singularity-v2/meta'

/**
 * Gallery order. Metas load eagerly (tiny); components load lazily so a heavy
 * WebGL variant costs nothing until selected. Add new variants here.
 */
export interface RegistryEntry {
  meta: VariantMeta
  load: () => Promise<{ default: ComponentType<VariantProps> }>
}

export const REGISTRY: RegistryEntry[] = [
  { meta: current, load: () => import('./variants/current') },
  { meta: wake, load: () => import('./variants/moire-wake') },
  { meta: signalPromo, load: () => import('./variants/signal-promo') },
  { meta: signal, load: () => import('./variants/signal') },
  { meta: prismPortrait, load: () => import('./variants/prism-portrait') },
  { meta: prismPortraitPrism, load: () => import('./variants/prism-portrait-prism') },
  { meta: prismOptical, load: () => import('./variants/prism-optical') },
  { meta: prismSingularity, load: () => import('./variants/prism-singularity') },
  { meta: prismConfluence, load: () => import('./variants/prism-confluence') },
  { meta: prismSingularityV2, load: () => import('./variants/prism-singularity-v2') },
]
