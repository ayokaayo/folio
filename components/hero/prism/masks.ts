/**
 * Builds packed RGBA mask textures (384x384) for the PrismHero WebGL2 shader:
 *   R: softly blurred silhouette matte (photographic shallow-DOF shadow)
 *   G: internal detail / cranial core density (drives inner ASCII & optional portrait clarity)
 *   B: directional left-rim + face emission zone (where iridescent prism & ASCII bloom)
 *   A: wide atmospheric halo for the backlit silhouette spill
 *
 * Two generators:
 * - `buildGhostMask()`: synchronous procedural 3/4 profile human silhouette ("Ghost in the Machine")
 * - `buildPortraitMask(src)`: real-time foreground matte + rim extraction from Miguel's studio portrait (/cv/MAF.jpg)
 */

const SIZE = 512

/** Fast separable box blur (3 passes approximates a true Gaussian blur cleanly). */
function blurChannel(src: Float32Array, w: number, h: number, radius: number, passes = 3): Float32Array {
  let a = new Float32Array(src)
  let b = new Float32Array(w * h)
  const r = Math.max(1, Math.round(radius))
  const inv = 1 / (2 * r + 1)

  for (let pass = 0; pass < passes; pass++) {
    // Horizontal pass
    for (let y = 0; y < h; y++) {
      const row = y * w
      let sum = 0
      for (let k = -r; k <= r; k++) {
        sum += a[row + Math.max(0, Math.min(w - 1, k))]
      }
      for (let x = 0; x < w; x++) {
        b[row + x] = sum * inv
        const addX = Math.min(w - 1, x + r + 1)
        const subX = Math.max(0, x - r)
        sum += a[row + addX] - a[row + subX]
      }
    }
    // Vertical pass
    for (let x = 0; x < w; x++) {
      let sum = 0
      for (let k = -r; k <= r; k++) {
        sum += b[Math.max(0, Math.min(h - 1, k)) * w + x]
      }
      for (let y = 0; y < h; y++) {
        a[y * w + x] = sum * inv
        const addY = Math.min(h - 1, y + r + 1)
        const subY = Math.max(0, y - r)
        sum += b[addY * w + x] - b[subY * w + x]
      }
    }
  }
  return a
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function packToCanvas(r: Float32Array, g: Float32Array, b: Float32Array, a: Float32Array): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(SIZE, SIZE)
  const out = img.data
  for (let i = 0; i < SIZE * SIZE; i++) {
    const o = i * 4
    out[o] = Math.round(clamp01(r[i]) * 255)
    out[o + 1] = Math.round(clamp01(g[i]) * 255)
    out[o + 2] = Math.round(clamp01(b[i]) * 255)
    out[o + 3] = Math.round(clamp01(a[i]) * 255)
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

/**
 * Computes the directional left-rim + face emission channel from a blurred silhouette matte.
 * The left rim lights up where the silhouette rises going left->right, plus a soft cranial focus envelope.
 */
function buildRimChannel(
  sil: Float32Array,
  detail: Float32Array,
  faceCenterX: number,
  faceCenterY: number,
  faceRx: number,
  faceRy: number,
  shiftLeft: number,
  shiftRight: number,
): Float32Array {
  const raw = new Float32Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++) {
    const yn = y / SIZE
    const row = y * SIZE
    for (let x = 0; x < SIZE; x++) {
      const xn = x / SIZE
      const xl = Math.max(0, x - shiftLeft)
      const xr = Math.min(SIZE - 1, x + shiftRight)
      // Positive along the left-facing illuminated boundary of the silhouette
      const edgeGrad = clamp01((sil[row + xr] - sil[row + xl]) * 1.95)
      // Also catch the top-left crown edge
      const yu = Math.max(0, y - Math.round(shiftLeft * 0.7))
      const yd = Math.min(SIZE - 1, y + Math.round(shiftRight * 0.7))
      const crownGrad = clamp01((sil[yd * SIZE + x] - sil[yu * SIZE + x]) * 1.3) * (1 - xn)

      // Focused head/face emission envelope (matching the glowing visor/brow prism in the video)
      const dx = (xn - faceCenterX) / faceRx
      const dy = (yn - faceCenterY) / faceRy
      const faceEnv = Math.exp(-(dx * dx + dy * dy))

      // Combine rim + face core so ASCII blooms warmly across the face and trails along the left rim
      const silBody = sil[row + x]
      const rim = edgeGrad * (0.55 + 0.65 * faceEnv) + crownGrad * 0.45 * faceEnv
      const core = faceEnv * (0.58 * silBody + 0.42 * detail[row + x])
      raw[row + x] = clamp01(rim * 0.95 + core * 0.85)
    }
  }
  return blurChannel(raw, SIZE, SIZE, 4, 2)
}

/**
 * Procedural "Ghost in the Machine" silhouette:
 * Sculptural 3/4 profile human head, neck, and shoulders facing slightly left,
 * heavily softened with multi-pass Gaussian blur for a shallow-DOF photographic feel.
 */
export function buildGhostMask(): HTMLCanvasElement {
  const src = document.createElement('canvas')
  src.width = SIZE
  src.height = SIZE
  const ctx = src.getContext('2d')!
  ctx.clearRect(0, 0, SIZE, SIZE)

  const S = SIZE
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()

  // Start at bottom-left torso edge, rise up to left shoulder, trace 3/4 profile facing left
  ctx.moveTo(S * 0.14, S * 1.04)
  // Left torso -> sloping left shoulder
  ctx.bezierCurveTo(S * 0.15, S * 0.84, S * 0.19, S * 0.73, S * 0.28, S * 0.69)
  // Left shoulder -> base of front throat
  ctx.bezierCurveTo(S * 0.34, S * 0.66, S * 0.38, S * 0.63, S * 0.395, S * 0.57)
  // Front throat -> under chin
  ctx.bezierCurveTo(S * 0.40, S * 0.54, S * 0.385, S * 0.52, S * 0.365, S * 0.505)
  // Chin contour
  ctx.bezierCurveTo(S * 0.348, S * 0.495, S * 0.348, S * 0.476, S * 0.360, S * 0.464)
  // Lower & upper lip slight curve
  ctx.bezierCurveTo(S * 0.352, S * 0.448, S * 0.348, S * 0.432, S * 0.356, S * 0.415)
  // Sub-nasal dip -> nose tip (facing left in soft 3/4 profile)
  ctx.bezierCurveTo(S * 0.340, S * 0.406, S * 0.326, S * 0.394, S * 0.333, S * 0.376)
  // Nose bridge -> brow indent
  ctx.bezierCurveTo(S * 0.343, S * 0.352, S * 0.356, S * 0.328, S * 0.358, S * 0.312)
  // Subtle brow ridge -> curved forehead
  ctx.bezierCurveTo(S * 0.354, S * 0.285, S * 0.364, S * 0.235, S * 0.398, S * 0.195)
  // Forehead -> crown of cranium
  ctx.bezierCurveTo(S * 0.445, S * 0.140, S * 0.535, S * 0.125, S * 0.605, S * 0.160)
  // Crown -> back of skull (occipital curve)
  ctx.bezierCurveTo(S * 0.675, S * 0.198, S * 0.702, S * 0.285, S * 0.688, S * 0.375)
  // Back of head -> nape of neck
  ctx.bezierCurveTo(S * 0.676, S * 0.445, S * 0.642, S * 0.495, S * 0.635, S * 0.555)
  // Back of neck -> sloping right/back shoulder
  ctx.bezierCurveTo(S * 0.632, S * 0.615, S * 0.690, S * 0.655, S * 0.765, S * 0.700)
  // Broad right shoulder -> bottom-right torso edge
  ctx.bezierCurveTo(S * 0.855, S * 0.755, S * 0.905, S * 0.865, S * 0.920, S * 1.04)
  ctx.closePath()
  ctx.fill()

  const rawAlpha = new Float32Array(SIZE * SIZE)
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data
  for (let i = 0; i < SIZE * SIZE; i++) {
    rawAlpha[i] = data[i * 4 + 3] / 255
  }

  // Photographic shallow-DOF silhouette & wide atmospheric halo
  const sil = blurChannel(rawAlpha, SIZE, SIZE, 11, 3)
  const halo = blurChannel(rawAlpha, SIZE, SIZE, 28, 3)

  // Cranial / visor-zone internal core (gives the Ghost in the Machine an inner glowing mind)
  const detail = new Float32Array(SIZE * SIZE)
  for (let y = 0; y < SIZE; y++) {
    const yn = y / SIZE
    const row = y * SIZE
    for (let x = 0; x < SIZE; x++) {
      const xn = x / SIZE
      // Horizontal neural visor band across brow/eyes/temple
      const vx = (xn - 0.46) / 0.17
      const vy = (yn - 0.315) / 0.115
      const visor = Math.exp(-(vx * vx + vy * vy))
      // Subtle vertical spine down the lit face/neck edge
      const sx = (xn - (0.39 + (yn - 0.35) * 0.08)) / 0.095
      const sy = (yn - 0.48) / 0.28
      const spine = Math.exp(-(sx * sx + sy * sy)) * 0.55
      detail[row + x] = clamp01((visor + spine) * sil[row + x])
    }
  }

  const rim = buildRimChannel(sil, detail, 0.44, 0.32, 0.21, 0.19, 10, 14)
  return packToCanvas(sil, detail, rim, halo)
}

/**
 * Extracts a clean backlit silhouette, facial luminance detail, and left-rim emission mask
 * directly from Miguel's studio portrait (/cv/MAF.jpg).
 *
 * Uses border-sampled studio backdrop estimation + BFS border flood-fill so bright internal
 * facial highlights never punch holes inside the silhouette while dreadlocks stay crisp.
 */
export async function buildPortraitMask(srcUrl = '/cv/MAF.jpg'): Promise<HTMLCanvasElement> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => resolve(el)
    el.onerror = reject
    el.src = srcUrl
  })

  const off = document.createElement('canvas')
  off.width = SIZE
  off.height = SIZE
  const ctx = off.getContext('2d')!

  // Frame Miguel slightly higher and larger so shoulders anchor cleanly at the bottom edge
  const scale = 1.08
  const drawW = SIZE * scale
  const drawH = SIZE * scale
  const dx = (SIZE - drawW) * 0.5
  const dy = (SIZE - drawH) * 0.15
  ctx.drawImage(img, dx, dy, drawW, drawH)

  const pixels = ctx.getImageData(0, 0, SIZE, SIZE).data

  // Sample average studio backdrop colour on top-left and top-right corners (handles studio light falloff)
  const samplePatch = (x0: number, y0: number, w: number, h: number): [number, number, number] => {
    let sr = 0, sg = 0, sb = 0, n = 0
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        const o = (y * SIZE + x) * 4
        sr += pixels[o]
        sg += pixels[o + 1]
        sb += pixels[o + 2]
        n++
      }
    }
    return [sr / n, sg / n, sb / n]
  }

  const bgTL = samplePatch(4, 4, 24, 24)
  const bgTR = samplePatch(SIZE - 28, 4, 24, 24)
  const bgML = samplePatch(4, Math.round(SIZE * 0.45), 18, 24)
  const bgMR = samplePatch(SIZE - 22, Math.round(SIZE * 0.45), 18, 24)

  // Compute per-pixel distance from the local interpolated studio backdrop
  const bgDist = new Float32Array(SIZE * SIZE)
  const luma = new Float32Array(SIZE * SIZE)

  for (let y = 0; y < SIZE; y++) {
    const ty = Math.min(1, y / (SIZE * 0.6))
    const row = y * SIZE
    for (let x = 0; x < SIZE; x++) {
      const tx = x / (SIZE - 1)
      const o = (row + x) * 4
      const r = pixels[o]
      const g = pixels[o + 1]
      const b = pixels[o + 2]

      const brL = bgTL[0] + (bgML[0] - bgTL[0]) * ty
      const bgL = bgTL[1] + (bgML[1] - bgTL[1]) * ty
      const bbL = bgTL[2] + (bgML[2] - bgTL[2]) * ty

      const brR = bgTR[0] + (bgMR[0] - bgTR[0]) * ty
      const bgR = bgTR[1] + (bgMR[1] - bgTR[1]) * ty
      const bbR = bgTR[2] + (bgMR[2] - bgTR[2]) * ty

      const er = brL + (brR - brL) * tx
      const eg = bgL + (bgR - bgL) * tx
      const eb = bbL + (bbR - bbL) * tx

      const dr = r - er
      const dg = g - eg
      const db = b - eb
      // Weight chroma so neutral studio shadow grey stays classified as background
      const maxC = Math.max(r, g, b)
      const minC = Math.min(r, g, b)
      const chroma = maxC - minC

      bgDist[row + x] = Math.sqrt(dr * dr + dg * dg + db * db) + chroma * 0.9
      luma[row + x] = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    }
  }

  // Flood-fill connected background starting from top, left, and right borders
  const isBg = new Uint8Array(SIZE * SIZE)
  const queue = new Int32Array(SIZE * SIZE)
  let head = 0
  let tail = 0
  const BG_THRESH = 34

  const pushIfBg = (idx: number) => {
    if (isBg[idx] === 0 && bgDist[idx] < BG_THRESH) {
      isBg[idx] = 1
      queue[tail++] = idx
    }
  }

  for (let x = 0; x < SIZE; x++) pushIfBg(x) // top row
  for (let y = 0; y < SIZE; y++) {
    pushIfBg(y * SIZE) // left edge
    pushIfBg(y * SIZE + SIZE - 1) // right edge
  }

  while (head < tail) {
    const idx = queue[head++]
    const x = idx % SIZE
    const y = (idx - x) / SIZE
    if (x > 0) pushIfBg(idx - 1)
    if (x < SIZE - 1) pushIfBg(idx + 1)
    if (y > 0) pushIfBg(idx - SIZE)
    if (y < SIZE - 1) pushIfBg(idx + SIZE)
  }

  // Build soft foreground matte (keeping interior solid, feathering the dreadlock/shoulder frontier)
  const rawMatte = new Float32Array(SIZE * SIZE)
  const rawDetail = new Float32Array(SIZE * SIZE)
  for (let i = 0; i < SIZE * SIZE; i++) {
    let m: number
    if (isBg[i] === 1) {
      // Soft feather near the threshold for wisps of hair
      m = clamp01((bgDist[i] - 18) / (BG_THRESH - 18)) * 0.25
    } else {
      m = clamp01((bgDist[i] - 14) / 26)
      // Ensure deep interior of silhouette stays solid
      m = Math.max(m, 0.94)
    }
    rawMatte[i] = m

    // Preserve crisp high-contrast tonal portrait detail inside the silhouette (eyes, brow, cheekbones, dreads)
    const x = (i % SIZE) / SIZE
    const y = Math.floor(i / SIZE) / SIZE
    const fdx = (x - 0.50) / 0.28
    const fdy = (y - 0.31) / 0.26
    const faceFocus = 0.48 + 0.52 * Math.exp(-(fdx * fdx + fdy * fdy))
    const tone = clamp01((luma[i] - 0.10) * 1.25)
    rawDetail[i] = tone * m * faceFocus
  }

  // Keep Miguel's dreadlocks and shoulders clearly recognizable while still soft-focus photographic.
  // Keep `detail` razor-crisp (no blur) so Portrait Reveal preserves clear eyes and facial features.
  const sil = blurChannel(rawMatte, SIZE, SIZE, 4, 2)
  const halo = blurChannel(rawMatte, SIZE, SIZE, 30, 3)

  // Rim light across left side of his face, dreads, and left shoulder + warm crown/eye prism core
  const rim = buildRimChannel(sil, rawDetail, 0.46, 0.29, 0.23, 0.21, 10, 15)
  return packToCanvas(sil, rawDetail, rim, halo)
}
