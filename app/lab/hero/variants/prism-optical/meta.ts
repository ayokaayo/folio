import type { VariantMeta } from '../../types'

export const meta: VariantMeta = {
  id: 'prism-optical',
  title: 'A2 · Optical Prism',
  author: 'gemini',
  concept:
    'Locked A version: real smoked flint-glass prism visualizing "converting raw compute into trustworthy tools & products" — coherent beam enters left, refracts into the prism spectrum + flowing ASCII rays on the right.',
  params: [
    { key: 'palette', label: 'Prism palette', type: 'select', options: ['prism', 'sage-prism', 'sage', 'ghost'], default: 'prism', group: 'Optics' },
    { key: 'beamAngle', label: 'Incident angle', type: 'range', min: -0.25, max: 0.45, step: 0.01, default: 0.14 },
    { key: 'dispersion', label: 'Spectral spread', type: 'range', min: 0.5, max: 1.6, step: 0.05, default: 1.0 },
    { key: 'backlight', label: 'Backlight mist', type: 'range', min: 0.2, max: 1.5, step: 0.05, default: 0.62, group: 'Atmosphere' },
    { key: 'prismGlow', label: 'Prism glow', type: 'range', min: 0.2, max: 1.8, step: 0.05, default: 1.05 },
    { key: 'grain', label: 'Tactile grain', type: 'range', min: 0, max: 0.24, step: 0.005, default: 0.115 },
    { key: 'charset', label: 'Charset', type: 'select', options: ['prism', 'ghost', 'lattice'], default: 'prism', group: 'ASCII Matrix' },
    { key: 'cellSize', label: 'Cell size (px)', type: 'range', min: 9, max: 20, step: 1, default: 12 },
    { key: 'asciiIntensity', label: 'Glyph brightness', type: 'range', min: 0.3, max: 2.0, step: 0.05, default: 1.35 },
    { key: 'speed', label: 'Stream speed', type: 'range', min: 0.2, max: 2.0, step: 0.05, default: 0.85 },
    { key: 'wake', label: 'Pointer wake', type: 'range', min: 0, max: 1.8, step: 0.05, default: 1.0 },
    { key: 'grid', label: 'Lattice dots', type: 'range', min: 0, max: 1, step: 0.05, default: 0.16, group: 'Layout' },
    { key: 'rightCol', label: 'Right column', type: 'select', options: ['off', 'metrics', 'telemetry'], default: 'off' },
    { key: 'badge', label: 'Status pill', type: 'toggle', default: true },
    { key: 'edge', label: 'Bottom edge', type: 'select', options: ['clean', 'dither', 'fade'], default: 'clean' },
  ],
}
