/**
 * Shared parameter types and curated defaults for the dark Prism hero variants:
 * - `portrait`: [A1] Miguel's locked stationary portrait on sage
 * - `portrait-prism`: [B1] stationary portrait with green/teal backdrop + vivid prism colours inside & on wake trail
 * - `optical`: [A2] locked real optical glass prism dispersion
 * - `singularity`: [B2] conceptual Singularity — gravitational lensing of spacetime coordinate geodesics around a silent horizon
 * - `confluence`: [B3] conceptual Analog (Bio) / Digital (Synthetic) — continuous organic morphogenesis quantizing into discrete prism ASCII
 */

export type PrismMode = 'portrait' | 'eclipse' | 'optical' | 'singularity' | 'confluence'

export type PrismValues = Record<string, number | string | boolean>

// [A1] Locked to Miguel's preferred tuned sage portrait settings
export const PORTRAIT_SETTINGS: PrismValues = {
  palette: 'sage',
  charset: 'prism',
  cellSize: 12,
  asciiIntensity: 1.55,
  prismGlow: 0.95,
  backlight: 0.6,
  clarity: 0.06,
  speed: 0.85,
  wake: 1.0,
  grain: 0.115,
  grid: 0.16,
  rightCol: 'off',
  badge: true,
  edge: 'clean',
}

// [B1] Green/teal backdrop + vivid prism colours inside portrait & wake trail
export const PORTRAIT_PRISM_SETTINGS: PrismValues = {
  ...PORTRAIT_SETTINGS,
  palette: 'sage-prism',
  prismGlow: 1.05,
}

// [A2] Locked real optical glass prism
export const OPTICAL_SETTINGS: PrismValues = {
  palette: 'prism',
  charset: 'prism',
  cellSize: 12,
  asciiIntensity: 1.35,
  prismGlow: 1.05,
  backlight: 0.62,
  beamAngle: 0.14,
  dispersion: 1.0,
  speed: 0.85,
  wake: 1.0,
  grain: 0.115,
  grid: 0.16,
  rightCol: 'off',
  badge: true,
  edge: 'clean',
}

// [B2] Conceptual Singularity: gravitational lensing of geodesics + photon-ring chromatic caustic
export const SINGULARITY_SETTINGS: PrismValues = {
  palette: 'sage-prism',
  charset: 'prism',
  cellSize: 15,
  asciiIntensity: 1.45,
  prismGlow: 1.05,
  backlight: 0.58,
  lensMass: 1.0,
  speed: 0.8,
  wake: 1.0,
  grain: 0.08625, // 25% less than the original 0.115
  grid: 0.14,
  rightCol: 'off',
  badge: true,
  edge: 'clean',
}

// [B3] Conceptual Analog (Bio) / Digital (Synthetic): continuous morphogenesis <-> discrete quantized ASCII
export const CONFLUENCE_SETTINGS: PrismValues = {
  palette: 'sage-prism',
  charset: 'prism',
  cellSize: 12,
  asciiIntensity: 1.4,
  prismGlow: 1.05,
  backlight: 0.62,
  frontier: 0.62,
  speed: 0.8,
  wake: 1.05,
  grain: 0.115,
  grid: 0.14,
  rightCol: 'off',
  badge: true,
  edge: 'clean',
}

export const ECLIPSE_SETTINGS: PrismValues = {
  palette: 'sage',
  charset: 'prism',
  cellSize: 12,
  asciiIntensity: 1.45,
  prismGlow: 1.0,
  backlight: 0.62,
  clarity: 0.0,
  echoStrength: 0.85,
  speed: 0.85,
  wake: 1.0,
  grain: 0.115,
  grid: 0.16,
  rightCol: 'off',
  badge: true,
  edge: 'clean',
}
