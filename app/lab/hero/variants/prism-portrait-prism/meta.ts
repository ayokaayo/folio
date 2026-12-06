import type { VariantMeta } from '../../types'

export const meta: VariantMeta = {
  id: 'prism-portrait-prism',
  title: 'B1 · Portrait (Teal + Prism)',
  author: 'gemini',
  concept:
    'Hybrid palette test: keeps the deep forest-teal nocturnal backdrop and sage mist from A1, while injecting the vivid rainbow prism spectrum inside the portrait rim, ASCII glyphs, and pointer wake trail.',
  params: [
    { key: 'palette', label: 'Prism palette', type: 'select', options: ['sage-prism', 'sage', 'prism', 'ghost'], default: 'sage-prism', group: 'Atmosphere' },
    { key: 'clarity', label: 'Face visibility', type: 'range', min: 0, max: 1.0, step: 0.02, default: 0.06 },
    { key: 'backlight', label: 'Backlight mist', type: 'range', min: 0.2, max: 1.5, step: 0.05, default: 0.6 },
    { key: 'prismGlow', label: 'Prism glow', type: 'range', min: 0.2, max: 1.8, step: 0.05, default: 1.05 },
    { key: 'grain', label: 'Tactile grain', type: 'range', min: 0, max: 0.24, step: 0.005, default: 0.115 },
    { key: 'charset', label: 'Charset', type: 'select', options: ['prism', 'ghost', 'lattice'], default: 'prism', group: 'ASCII Matrix' },
    { key: 'cellSize', label: 'Cell size (px)', type: 'range', min: 9, max: 20, step: 1, default: 12 },
    { key: 'asciiIntensity', label: 'Glyph brightness', type: 'range', min: 0.3, max: 2.0, step: 0.05, default: 1.55 },
    { key: 'speed', label: 'Shimmer speed', type: 'range', min: 0.2, max: 2.0, step: 0.05, default: 0.85 },
    { key: 'wake', label: 'Pointer wake', type: 'range', min: 0, max: 1.8, step: 0.05, default: 1.0 },
    { key: 'grid', label: 'Lattice dots', type: 'range', min: 0, max: 1, step: 0.05, default: 0.16, group: 'Layout' },
    { key: 'rightCol', label: 'Right column', type: 'select', options: ['off', 'metrics', 'telemetry'], default: 'off' },
    { key: 'badge', label: 'Status pill', type: 'toggle', default: true },
    { key: 'edge', label: 'Bottom edge', type: 'select', options: ['clean', 'dither', 'fade'], default: 'clean' },
  ],
}
