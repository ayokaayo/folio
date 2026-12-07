import type { VariantMeta } from '../../types'

export const meta: VariantMeta = {
  id: 'prism-singularity',
  title: 'B2 · Singularity (Lensing)',
  author: 'gemini',
  concept:
    'Conceptual Singularity without sci-fi cliches: real Einstein gravitational lensing bends an architectural coordinate lattice around a silent matte-black event horizon. Chromatic prism arcs and shimmering ASCII condense strictly along the asymptotic photon-sphere caustic while pointer movement shifts the background light source.',
  params: [
    { key: 'palette', label: 'Prism palette', type: 'select', options: ['sage-prism', 'prism', 'sage', 'ghost'], default: 'sage-prism', group: 'Metric' },
    { key: 'lensMass', label: 'Horizon mass', type: 'range', min: 0.65, max: 1.45, step: 0.05, default: 1.0 },
    { key: 'backlight', label: 'Backlight mist', type: 'range', min: 0.2, max: 1.5, step: 0.05, default: 0.58, group: 'Atmosphere' },
    { key: 'prismGlow', label: 'Caustic glow', type: 'range', min: 0.2, max: 1.8, step: 0.05, default: 1.05 },
    { key: 'grain', label: 'Tactile grain', type: 'range', min: 0, max: 0.24, step: 0.005, default: 0.115 },
    { key: 'charset', label: 'Charset', type: 'select', options: ['prism', 'ghost', 'lattice'], default: 'prism', group: 'ASCII Matrix' },
    { key: 'cellSize', label: 'Cell size (px)', type: 'range', min: 9, max: 20, step: 1, default: 15 },
    { key: 'asciiIntensity', label: 'Glyph brightness', type: 'range', min: 0.3, max: 2.0, step: 0.05, default: 1.45 },
    { key: 'speed', label: 'Orbit speed', type: 'range', min: 0.2, max: 2.0, step: 0.05, default: 0.8 },
    { key: 'wake', label: 'Pointer wake', type: 'range', min: 0, max: 1.8, step: 0.05, default: 1.0 },
    { key: 'grid', label: 'Lattice dots', type: 'range', min: 0, max: 1, step: 0.05, default: 0.14, group: 'Layout' },
    { key: 'rightCol', label: 'Right column', type: 'select', options: ['off', 'metrics', 'telemetry'], default: 'off' },
    { key: 'badge', label: 'Status pill', type: 'toggle', default: true },
    { key: 'edge', label: 'Bottom edge', type: 'select', options: ['clean', 'dither', 'fade'], default: 'clean' },
  ],
}
