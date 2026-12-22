'use client'

/**
 * PrismHero: dark atmospheric hero with a backlit blurred silhouette (either Miguel's portrait
 * or a procedural "Ghost in the Machine" 3/4 profile), flowing iridescent prism aura, and a
 * lattice-aligned shimmering ASCII glyph matrix in WebGL2.
 *
 * Retrofits the existing hero architecture:
 * - Uses approved copy from components/hero/copy.ts
 * - Aligns copy & glyph cells to the site's .lattice 16px grid
 * - Reuses hooks (cappedDpr, useActive, useLatest, usePrefersReducedMotion) from components/hero/field/hooks.ts
 * - Supports interactive pointer wake + micro-parallax, WCAG 2.2.2 pause toggle, and reduced motion
 * - Signals `data-hero-theme="dark"` on <html> while mounted so Navigation.tsx adapts contrast cleanly
 */

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { HERO_COPY } from '../copy'
import { cappedDpr, useActive, useLatest, usePrefersReducedMotion } from '../field/hooks'
import { buildGlyphAtlas } from './glyphAtlas'
import { buildGhostMask, buildPortraitMask } from './masks'
import {
  CONFLUENCE_SETTINGS,
  ECLIPSE_SETTINGS,
  OPTICAL_SETTINGS,
  PORTRAIT_SETTINGS,
  SINGULARITY_SETTINGS,
  type PrismMode,
  type PrismValues,
} from './settings'
import { TRAIL_LEN, fragment, vertex } from './shader'
import { placeSingularity } from './layout'

const MODE_INDEX: Record<PrismMode, number> = {
  portrait: 0,
  eclipse: 1,
  optical: 2,
  singularity: 3,
  confluence: 4,
}

const PALETTE_INDEX: Record<string, number> = {
  prism: 0,
  sage: 1,
  ghost: 2,
  'sage-prism': 3,
}

const EDGE_INDEX: Record<string, number> = {
  clean: 0,
  dither: 1,
  fade: 2,
}

const WAKE_LIFE = 1.45

const METRICS = [
  { value: '10+ yrs', label: 'B2B & AI Systems' },
  { value: '4×', label: 'Industry Awards' },
  { value: '2017', label: 'AI in Production' },
] as const

interface PrismHeroProps {
  mode: PrismMode
  values?: PrismValues
  reducedMotion?: boolean
  /** In /lab/hero, main has pt-20; pull up behind the 80px transparent nav just like SignalHero. */
  lab?: boolean
  /** Keeps the WebGL canvas deferred until the client A/B assignment resolves (zero flash). */
  suppressCanvas?: boolean
}

export default function PrismHero({
  mode,
  values,
  reducedMotion: forcedReduced,
  lab = false,
  suppressCanvas = false,
}: PrismHeroProps) {
  const defaults =
    mode === 'portrait'
      ? PORTRAIT_SETTINGS
      : mode === 'eclipse'
        ? ECLIPSE_SETTINGS
        : mode === 'optical'
          ? OPTICAL_SETTINGS
          : mode === 'singularity'
            ? SINGULARITY_SETTINGS
            : CONFLUENCE_SETTINGS
  const mergedValues: PrismValues = { ...defaults, ...values }

  const osReduced = usePrefersReducedMotion()
  const reducedMotion = forcedReduced ?? osReduced
  const copy = HERO_COPY

  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const active = useActive(sectionRef)

  const [paused, setPaused] = useState(false)
  const [glFailed, setGlFailed] = useState(false)
  const [telemetry, setTelemetry] = useState({ cols: 0, rows: 0 })

  const vRef = useLatest(mergedValues)
  const rmRef = useLatest(reducedMotion)
  const activeRef = useLatest(active)
  const pausedRef = useLatest(paused)
  const modeRef = useLatest(mode)

  // Inform Navigation.tsx that a dark hero occupies the top of the page so transparent nav links stay legible.
  useEffect(() => {
    const root = document.documentElement
    const prev = root.dataset.heroTheme
    root.dataset.heroTheme = 'dark'
    return () => {
      if (prev) root.dataset.heroTheme = prev
      else delete root.dataset.heroTheme
    }
  }, [])

  const charsetKey = String(mergedValues.charset ?? 'prism')

  useEffect(() => {
    if (suppressCanvas) return
    const canvas = canvasRef.current
    const section = sectionRef.current
    if (!canvas || !section) return

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: process.env.NODE_ENV !== 'production',
    })
    if (!gl) {
      setGlFailed(true)
      return
    }

    const onLost = () => setGlFailed(true)
    canvas.addEventListener('webglcontextlost', onLost)

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      return sh
    }
    const vs = compile(gl.VERTEX_SHADER, vertex)
    const fs = compile(gl.FRAGMENT_SHADER, fragment)
    const prog = gl.createProgram()!
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.deleteShader(vs)
    gl.deleteShader(fs)

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setGlFailed(true)
      return
    }

    // Fullscreen triangle-strip quad
    const buf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'aPos')

    const U = (name: string) => gl.getUniformLocation(prog, name)
    const loc = {
      res: U('uRes'),
      dpr: U('uDpr'),
      time: U('uTime'),
      mode: U('uMode'),
      cell: U('uCell'),
      origin: U('uOrigin'),
      ascii: U('uAscii'),
      glow: U('uGlow'),
      backlight: U('uBacklight'),
      clarity: U('uClarity'),
      echo: U('uEcho'),
      beamAngle: U('uBeamAngle'),
      dispersion: U('uDispersion'),
      singularity: U('uSingularity'),
      frontier: U('uFrontier'),
      grain: U('uGrain'),
      grid: U('uGrid'),
      wake: U('uWake'),
      palette: U('uPalette'),
      edge: U('uEdge'),
      pointer: U('uPointer'),
      trail: U('uTrail'),
      subjectRect: U('uSubjectRect'),
      mask: U('uMask'),
      atlas: U('uAtlas'),
      reduced: U('uReduced'),
    }

    const createTex = (unit: number) => {
      const tex = gl.createTexture()!
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      return tex
    }

    const maskTex = createTex(0)
    const atlasTex = createTex(1)

    const uploadCanvas = (tex: WebGLTexture, unit: number, src: HTMLCanvasElement) => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
    }

    // Immediate first-frame mask: procedural fallback while portrait loads (unused by pure 3D ghost mode)
    uploadCanvas(maskTex, 0, buildGhostMask())

    let alive = true
    if (mode === 'portrait' || mode === 'eclipse') {
      buildPortraitMask('/cv/MAF.jpg')
        .then(portraitCanvas => {
          if (!alive) return
          uploadCanvas(maskTex, 0, portraitCanvas)
        })
        .catch(() => {
          // Keep fallback silently if portrait image fails
        })
    }

    // Build ASCII glyph atlas (and rebuild once IBM Plex Mono finishes loading so strokes are exact)
    const uploadAtlas = () => {
      if (!alive) return
      const font = getComputedStyle(document.body).fontFamily
      const { canvas: atlasCanvas } = buildGlyphAtlas(charsetKey, font)
      uploadCanvas(atlasTex, 1, atlasCanvas)
    }
    uploadAtlas()
    document.fonts?.ready.then(uploadAtlas)

    // Pointer parallax + trail ring buffer
    const pointerTarget = { x: 0, y: 0 }
    const pointerSmooth = { x: 0, y: 0 }
    const trail = Array.from({ length: TRAIL_LEN }, () => ({ x: 0, y: 0, born: -99, strength: 0 }))
    let trailHead = 0
    let lastPt = { x: 0, y: 0, has: false }
    const trailFlat = new Float32Array(TRAIL_LEN * 4)

    let simTime = 0
    let lastFrame = performance.now()
    let width = 1
    let height = 1
    let dpr = 1
    let originX = 16
    let copyTop = 320
    // Match Tailwind's viewport breakpoint, even when scrollbar-gutter narrows the canvas.
    const desktopLayout = window.matchMedia('(min-width: 1024px)')

    const measure = () => {
      const rect = section.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      copyTop = copyRef.current ? copyRef.current.getBoundingClientRect().top - rect.top : 320
      dpr = cappedDpr(2)
      const pw = Math.round(width * dpr)
      const ph = Math.round(height * dpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
      if (probeRef.current) {
        const pr = probeRef.current.getBoundingClientRect()
        originX = Math.max(0, pr.left - rect.left)
      }
      const cellH = Math.max(8, Number(vRef.current.cellSize ?? 13))
      setTelemetry({
        cols: Math.round(width / (cellH * 0.72)),
        rows: Math.round(height / cellH),
      })
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(section)
    if (copyRef.current) ro.observe(copyRef.current)
    document.fonts?.ready.then(() => { if (alive) measure() })

    const onMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      pointerTarget.x = (x / Math.max(1, rect.width)) * 2 - 1
      pointerTarget.y = (y / Math.max(1, rect.height)) * 2 - 1

      if (!rmRef.current && !pausedRef.current) {
        const dist = lastPt.has ? Math.hypot(x - lastPt.x, y - lastPt.y) : 14
        if (dist >= 10) {
          trail[trailHead] = {
            x,
            y,
            born: simTime,
            strength: Math.min(1, 0.45 + dist / 45),
          }
          trailHead = (trailHead + 1) % TRAIL_LEN
          lastPt = { x, y, has: true }
        }
      }
    }

    const onLeave = () => {
      pointerTarget.x = 0
      pointerTarget.y = 0
      lastPt.has = false
    }

    section.addEventListener('pointermove', onMove, { passive: true })
    section.addEventListener('pointerleave', onLeave)

    let raf = 0
    const draw = (now: number) => {
      if (!alive) return
      raf = requestAnimationFrame(draw)

      const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
      lastFrame = now

      if (!activeRef.current) return

      const v = vRef.current
      const reduced = rmRef.current
      const isPaused = pausedRef.current
      const speed = Number(v.speed ?? 1)

      if (!reduced && !isPaused) {
        simTime += dt * speed
        const ease = 1 - Math.exp(-dt * 4.5)
        pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * ease
        pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * ease
      } else if (reduced) {
        // Composed serene still frame under reduced motion
        simTime = 1.8
        pointerSmooth.x = 0
        pointerSmooth.y = 0
      }

      // Pack pointer wake trail
      for (let i = 0; i < TRAIL_LEN; i++) {
        const tr = trail[i]
        const age = reduced ? 1 : (simTime - tr.born) / WAKE_LIFE
        const o = i * 4
        if (age >= 0 && age < 1 && tr.strength > 0) {
          trailFlat[o] = tr.x
          trailFlat[o + 1] = tr.y
          trailFlat[o + 2] = age
          trailFlat[o + 3] = tr.strength
        } else {
          trailFlat[o] = 0
          trailFlat[o + 1] = 0
          trailFlat[o + 2] = 1
          trailFlat[o + 3] = 0
        }
      }

      // Responsive portrait box placement (unused by pure optical modes)
      const isDesktop = width >= 1024
      const isTablet = width >= 640 && width < 1024
      const boxSize = isDesktop
        ? Math.min(Math.max(height * 0.96, 540), Math.min(width * 0.62, 840))
        : isTablet
          ? Math.min(height * 0.86, width * 0.78)
          : Math.min(height * 0.72, width * 1.15)
      const cx = isDesktop ? width * 0.545 : isTablet ? width * 0.65 : width * 0.66
      const boxX = cx - boxSize * 0.5
      const boxY = isDesktop ? height - boxSize * 0.94 : isTablet ? height - boxSize * 0.92 : height - boxSize * 0.90

      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.useProgram(prog)

      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, maskTex)
      gl.uniform1i(loc.mask, 0)

      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, atlasTex)
      gl.uniform1i(loc.atlas, 1)

      gl.uniform2f(loc.res, width, height)
      gl.uniform1f(loc.dpr, dpr)
      gl.uniform1f(loc.time, simTime)
      gl.uniform1i(loc.mode, MODE_INDEX[modeRef.current] ?? 0)
      gl.uniform1f(loc.cell, Number(v.cellSize ?? 12))
      gl.uniform2f(loc.origin, originX, 0)
      gl.uniform1f(loc.ascii, Number(v.asciiIntensity ?? 1.55))
      gl.uniform1f(loc.glow, Number(v.prismGlow ?? 0.95))
      gl.uniform1f(loc.backlight, Number(v.backlight ?? 0.6))
      gl.uniform1f(loc.clarity, Number(v.clarity ?? 0.06))
      gl.uniform1f(loc.echo, Number(v.echoStrength ?? 0.85))
      gl.uniform1f(loc.beamAngle, Number(v.beamAngle ?? 0.14))
      gl.uniform1f(loc.dispersion, Number(v.dispersion ?? 1.0))
      const hole = placeSingularity(width, height, copyTop, Number(v.lensMass ?? 1.0), desktopLayout.matches)
      gl.uniform3f(loc.singularity, hole.x, hole.y, hole.radius)
      gl.uniform1f(loc.frontier, Number(v.frontier ?? 0.62))
      gl.uniform1f(loc.grain, Number(v.grain ?? 0.115))
      gl.uniform1f(loc.grid, Number(v.grid ?? 0.18))
      gl.uniform1f(loc.wake, Number(v.wake ?? 1.0))
      gl.uniform1i(loc.palette, PALETTE_INDEX[String(v.palette ?? 'prism')] ?? 0)
      gl.uniform1i(loc.edge, EDGE_INDEX[String(v.edge ?? 'clean')] ?? 0)
      gl.uniform2f(loc.pointer, pointerSmooth.x, pointerSmooth.y)
      gl.uniform4fv(loc.trail, trailFlat)
      gl.uniform4f(loc.subjectRect, boxX, boxY, boxSize, boxSize)
      gl.uniform1f(loc.reduced, reduced ? 1 : 0)

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    raf = requestAnimationFrame(draw)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.deleteTexture(maskTex)
      gl.deleteTexture(atlasTex)
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
    }
    // Render loop reads live params from refs; rebuild GPU resources if mode, charset, or mount readiness changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, charsetKey, suppressCanvas])

  const rightCol = String(mergedValues.rightCol ?? 'off')
  const showBadge = Boolean(mergedValues.badge ?? true)
  const paletteKey = String(mergedValues.palette ?? 'prism')
  const accentText =
    paletteKey === 'ghost' ? '#7FE8D8' : paletteKey === 'sage' || paletteKey === 'sage-prism' ? '#7CE3B8' : '#7BE2B8'

  return (
    <section
      ref={sectionRef}
      data-dark-hero="true"
      data-art-unavailable={glFailed || suppressCanvas || undefined}
      className={`relative ${lab ? '-mt-20' : ''} ${mode === 'singularity' ? 'singularity-hero' : ''} overflow-hidden text-[#F4F6FA]`}
      style={{
        background:
          glFailed
            ? 'radial-gradient(ellipse at 34% 62%, #243850 0%, #091322 48%, #04070D 100%)'
            : '#04070D',
        minHeight: 'calc(clamp(620px, 84vh, 840px) + 80px)',
        touchAction: 'pan-y pinch-zoom',
      }}
    >
      {/* WebGL2 dark field canvas */}
      {!glFailed && !suppressCanvas && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
          aria-hidden
        />
      )}

      {/* Subtle mobile/tablet scrim so white copy, secondary button, and metrics stay crisp over the glow */}
      <div
        className="absolute inset-0 pointer-events-none lg:hidden"
        style={{
          background:
            mode === 'singularity'
              ? 'linear-gradient(180deg, rgba(4,7,13,0.08) 0%, rgba(4,7,13,0.12) 30%, rgba(4,7,13,0.65) 55%, rgba(4,7,13,0.72) 100%)'
              : 'linear-gradient(180deg, rgba(4,7,13,0.48) 0%, rgba(4,7,13,0.52) 48%, rgba(4,7,13,0.72) 100%)',
        }}
        aria-hidden
      />

      {/* Measures the lattice content left origin for cell alignment */}
      <div className="lattice absolute inset-x-0 top-0 h-0 pointer-events-none" aria-hidden>
        <div ref={probeRef} className="w-full h-0" />
      </div>

      {/* Main Hero Content Layer (12-column lattice) */}
      <div
        className="prism-content relative z-10 lattice flex flex-col justify-between min-h-[calc(clamp(620px,84vh,840px)+80px)] pt-32 pb-20 lg:pt-36 lg:pb-24"
        style={{ fontFamily: 'var(--font-ibm-plex-mono)' }}
      >
        <div className="prism-copy-layout my-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-12 lg:gap-8">
          {/* Left Copy Column: wider breathing room when right column is hidden */}
          <div
            ref={copyRef}
            className={
              rightCol === 'off'
                ? 'w-full lg:w-[round(calc((100%-11*16px)/12*8+7*16px),1px)]'
                : 'w-full lg:w-[round(calc((100%-11*16px)/12*5+4*16px),1px)]'
            }
          >
            {showBadge && (
              <div className="inline-flex items-center gap-2 sm:gap-2.5 px-3 sm:px-3.5 py-1.5 mb-7 rounded-full border border-white/15 bg-[#050C0D]/55 backdrop-blur-md text-[clamp(8px,2.6vw,10px)] sm:text-[11px] leading-none tracking-normal sm:tracking-[0.05em] text-white/80">
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: accentText,
                    boxShadow: `0 0 8px ${accentText}`,
                  }}
                  aria-hidden
                />
                <span>Product Design · Apps · Audits · Consulting</span>
              </div>
            )}

            <h1 className="font-mono font-normal tracking-[-0.03em] text-[clamp(32px,3.9vw,54px)] leading-[1.08] text-white">
              <span className="block">Intelligent</span>
              <span className="block sm:whitespace-nowrap">
                <span
                  style={{
                    color: accentText,
                    textShadow: `0 0 28px ${accentText}44`,
                  }}
                >
                  Systems
                </span>{' '}
                Designer.
              </span>
            </h1>

            <p className="mt-6 font-mono text-[13.5px] md:text-[14px] leading-[1.65] text-white/75 max-w-[74ch]">
              {copy.headline[1]}.
              <br className="hidden lg:block" />{' '}
              {copy.subhead[0]}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href={copy.cta.href}
                className="hero-cta group inline-flex items-center justify-between gap-5 px-6 py-3 rounded-full bg-[#F7F5F0] text-[#070B14] hover:bg-[#7BE2B8] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BE2B8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04070D]"
              >
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em]">
                  {copy.cta.label}
                </span>
                <svg
                  className="hero-cta-arrow w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.75}
                    d="M17 8l4 4m0 0l-4 4m4-4H3"
                  />
                </svg>
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center px-5 py-3 rounded-full border border-white/20 bg-[#050914]/65 backdrop-blur-md text-white/85 hover:text-white hover:border-white/40 hover:bg-[#081022]/80 transition-colors duration-200 font-mono text-[11px] uppercase tracking-[0.08em]"
              >
                About
              </Link>
            </div>
          </div>

          {/* Right Column: Proof Metrics (mirroring reference video) or Live Telemetry */}
          {rightCol === 'metrics' && (
            <aside
              aria-label="Key milestones"
              className="grid grid-cols-3 gap-4 px-4 py-4 -mx-1 rounded-xl border border-white/10 bg-[#040812]/65 backdrop-blur-md lg:border-0 lg:bg-transparent lg:backdrop-blur-none lg:p-0 lg:mx-0 lg:flex lg:flex-col lg:gap-10 lg:w-[round(calc((100%-11*16px)/12*3+2*16px),1px)] lg:pl-8"
            >
              {METRICS.map(m => (
                <div key={m.label}>
                  <div className="font-mono font-light tracking-[-0.03em] text-[clamp(22px,2.4vw,34px)] leading-none text-white/95 tabular-nums">
                    {m.value}
                  </div>
                  <div className="mt-2 font-mono text-[11px] leading-[1.45] text-white/55">
                    {m.label}
                  </div>
                </div>
              ))}
            </aside>
          )}

          {rightCol === 'telemetry' && (
            <aside
              aria-hidden
              className="hidden lg:flex flex-col items-end gap-5 text-right w-[round(calc((100%-11*16px)/12*3+2*16px),1px)]"
            >
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
                  FIELD / SUBJECT
                </div>
                <div className="mt-1 font-mono text-[14px] text-white/85 uppercase">
                  {mode === 'portrait'
                    ? 'MAF_PORTRAIT.LOCKED'
                    : mode === 'eclipse'
                      ? 'MAF_SILHOUETTE.ECLIPSE'
                      : mode === 'optical'
                        ? 'OPTICAL_PRISM.SNELL'
                        : mode === 'singularity'
                          ? 'SINGULARITY.LENSING'
                          : 'BIO_SYNTHETIC.PHASE'}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
                  GLYPH LATTICE
                </div>
                <div className="mt-1 font-mono text-[14px] text-white/85 tabular-nums">
                  {telemetry.cols} × {telemetry.rows} CELLS
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">
                  SPECTRUM
                </div>
                <div className="mt-1 inline-flex items-center gap-2 font-mono text-[12px] text-white/75 uppercase">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: accentText }}
                  />
                  {paletteKey}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Bottom-left WCAG 2.2.2 Pause/Play control (mirrors SignalHero) */}
      {!glFailed && !reducedMotion && (
        <div
          className="lattice absolute inset-x-0 bottom-5 z-20 flex items-center justify-between pointer-events-none"
          style={{ fontFamily: 'var(--font-ibm-plex-mono)' }}
        >
          <button
            type="button"
            onClick={() => setPaused(p => !p)}
            aria-pressed={paused}
            aria-label={paused ? 'Play hero animation' : 'Pause hero animation'}
            className="pointer-events-auto inline-flex items-center gap-2 px-2 py-1 -ml-2 rounded text-[10px] uppercase tracking-[0.1em] text-white/40 hover:text-white/85 focus-visible:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40 transition-colors"
          >
            <svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor" aria-hidden>
              {paused ? (
                <path d="M1.5 0.5 L9 5 L1.5 9.5 Z" />
              ) : (
                <path d="M1 0.5 H3.6 V9.5 H1 Z M6.4 0.5 H9 V9.5 H6.4 Z" />
              )}
            </svg>
            <span>{paused ? 'Paused' : 'Live'}</span>
          </button>
        </div>
      )}
    </section>
  )
}
