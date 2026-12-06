/**
 * Builds a crisp monospace ASCII glyph strip for the Prism WebGL2 shader.
 * Characters are ordered from sparse/light (index 0) to dense/hot (index 15),
 * mirroring the tactile terminal character vocabulary in the reference video.
 */

export const GLYPH_COUNT = 16

export const CHARSETS: Record<string, string> = {
  // Faithful to the video: airy dots, colons, math operators, slashes, 's', 't', '2' (no heavy solid blobs)
  prism: ' .:-/=+*st=2+t2*',
  // Technical / neural telemetry feel for Ghost in the Machine (crisp, airy binary & operators)
  ghost: ' .:-/=+*01t2s=12',
  // Geometric / lattice marks echoing the earlier moiré field
  lattice: ' .·:+x=*/+-:=+x*',
}

export interface GlyphAtlasResult {
  canvas: HTMLCanvasElement
  cols: number
}

/**
 * Renders 16 monochrome white glyphs into a single horizontal strip (1024x64)
 * so the fragment shader can sample any character with a single texture fetch.
 */
export function buildGlyphAtlas(charsetName = 'prism', fontFamily?: string): GlyphAtlasResult {
  const chars = CHARSETS[charsetName] ?? CHARSETS.prism
  const cellW = 64
  const cellH = 64
  const canvas = document.createElement('canvas')
  canvas.width = cellW * GLYPH_COUNT
  canvas.height = cellH

  const ctx = canvas.getContext('2d')
  if (!ctx) return { canvas, cols: GLYPH_COUNT }

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const family = fontFamily || '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.font = `500 44px ${family}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#FFFFFF'

  for (let i = 0; i < GLYPH_COUNT; i++) {
    const ch = chars[i] ?? ' '
    if (ch === ' ') continue
    const cx = i * cellW + cellW * 0.5
    const cy = cellH * 0.52
    ctx.fillText(ch, cx, cy)
  }

  return { canvas, cols: GLYPH_COUNT }
}
