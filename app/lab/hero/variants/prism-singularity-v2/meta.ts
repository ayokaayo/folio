import type { VariantMeta } from '../../types'

export const meta: VariantMeta = {
  id: 'prism-singularity-v2',
  title: 'B2 · Singularity v2 (Accretion)',
  author: 'claude',
  concept:
    'Singularity with bigger glyphs and a trail that falls in: the pointer pulls its trail towards itself, the horizon pulls harder and always wins, and a trail left alone spirals in, stretches and dies at the horizon. At unpredictable moments the horizon lets out a small burst of glyphs and glow from a random point, each a different size and shape. On phones the hole sits above the copy instead of behind it.',
  params: [
    { key: 'palette', label: 'Prism palette', type: 'select', options: ['sage-prism', 'prism', 'sage', 'ghost'], default: 'sage-prism', group: 'Metric' },
    { key: 'lensMass', label: 'Horizon mass', type: 'range', min: 0.65, max: 1.45, step: 0.05, default: 1.0 },
    { key: 'backlight', label: 'Backlight mist', type: 'range', min: 0.2, max: 1.5, step: 0.05, default: 0.58, group: 'Atmosphere' },
    { key: 'prismGlow', label: 'Caustic glow', type: 'range', min: 0.2, max: 1.8, step: 0.05, default: 1.05 },
    { key: 'grain', label: 'Tactile grain', type: 'range', min: 0, max: 0.24, step: 0.005, default: 0.115 },
    { key: 'charset', label: 'Charset', type: 'select', options: ['prism', 'ghost', 'lattice'], default: 'prism', group: 'ASCII Matrix' },
    { key: 'cellSize', label: 'Cell size (px)', type: 'range', min: 10, max: 26, step: 1, default: 17 },
    { key: 'asciiIntensity', label: 'Glyph brightness', type: 'range', min: 0.3, max: 2.0, step: 0.05, default: 1.4 },
    { key: 'speed', label: 'Orbit speed', type: 'range', min: 0.2, max: 2.0, step: 0.05, default: 0.8 },
    { key: 'wake', label: 'Trail brightness', type: 'range', min: 0, max: 1.8, step: 0.05, default: 1.0, group: 'Gravity' },
    { key: 'gravity', label: 'Horizon gravity', type: 'range', min: 0.4, max: 2.5, step: 0.05, default: 1.0 },
    { key: 'pull', label: 'Pointer pull', type: 'range', min: 0, max: 2.5, step: 0.05, default: 1.0 },
    { key: 'bursts', label: 'Energy bursts', type: 'toggle', default: true },
    { key: 'burstEvery', label: 'Burst every ~(s)', type: 'range', min: 4, max: 30, step: 1, default: 11 },
    { key: 'grid', label: 'Lattice dots', type: 'range', min: 0, max: 1, step: 0.05, default: 0.14, group: 'Layout' },
    { key: 'badge', label: 'Status pill', type: 'toggle', default: true },
    { key: 'edge', label: 'Bottom edge', type: 'select', options: ['clean', 'dither', 'fade'], default: 'clean' },
  ],
}
