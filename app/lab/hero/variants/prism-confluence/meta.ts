import type { VariantMeta } from '../../types'

export const meta: VariantMeta = {
  id: 'prism-confluence',
  title: 'B3 · Bio / Synthetic',
  author: 'gemini',
  concept:
    'Conceptual Analog (Bio) <-> Digital (Synthetic) without cliches: one underlying organic morphogenesis field rendered continuously in warm fluid grain on the left, and discretized into quantized lattice steps and shimmering prism ASCII on the right, meeting across a living chromatic phase boundary.',
  params: [
    { key: 'palette', label: 'Prism palette', type: 'select', options: ['sage-prism', 'prism', 'sage', 'ghost'], default: 'sage-prism', group: 'Phase Field' },
    { key: 'frontier', label: 'Phase boundary', type: 'range', min: 0.34, max: 0.76, step: 0.02, default: 0.62 },
    { key: 'backlight', label: 'Backlight mist', type: 'range', min: 0.2, max: 1.5, step: 0.05, default: 0.62, group: 'Atmosphere' },
    { key: 'prismGlow', label: 'Frontier glow', type: 'range', min: 0.2, max: 1.8, step: 0.05, default: 1.05 },
    { key: 'grain', label: 'Analog grain', type: 'range', min: 0, max: 0.24, step: 0.005, default: 0.115 },
    { key: 'charset', label: 'Charset', type: 'select', options: ['prism', 'ghost', 'lattice'], default: 'prism', group: 'ASCII Matrix' },
    { key: 'cellSize', label: 'Cell size (px)', type: 'range', min: 9, max: 20, step: 1, default: 12 },
    { key: 'asciiIntensity', label: 'Glyph brightness', type: 'range', min: 0.3, max: 2.0, step: 0.05, default: 1.4 },
    { key: 'speed', label: 'Growth speed', type: 'range', min: 0.2, max: 2.0, step: 0.05, default: 0.8 },
    { key: 'wake', label: 'Pointer wake', type: 'range', min: 0, max: 1.8, step: 0.05, default: 1.05 },
    { key: 'grid', label: 'Lattice dots', type: 'range', min: 0, max: 1, step: 0.05, default: 0.14, group: 'Layout' },
    { key: 'rightCol', label: 'Right column', type: 'select', options: ['off', 'metrics', 'telemetry'], default: 'off' },
    { key: 'badge', label: 'Status pill', type: 'toggle', default: true },
    { key: 'edge', label: 'Bottom edge', type: 'select', options: ['clean', 'dither', 'fade'], default: 'clean' },
  ],
}
