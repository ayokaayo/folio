'use client'

/**
 * Singularity v2: the home page's Singularity hero (A/B arm), forked from PrismHero's `singularity` mode,
 * which stays in the lab as v1 for comparison.
 *
 * - Bigger glyph cells.
 * - The pointer trail is a set of particles: the hole's gravity pulls them in, the pointer pulls
 *   nearby ones towards itself, and the hole always wins (see ./physics.ts). They stretch as they
 *   near the horizon, cross it, flare the photon ring and are gone.
 * - At unpredictable moments the horizon lets out a small burst of glyphs and glow from a random point, each a different size and shape.
 * - Phones and tablets: the copy sits at the bottom and the hole sits in the open space above it,
 *   instead of behind the headline; far-field lensing is confined so the lattice doesn't streak.
 */

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { HERO_COPY } from '../../copy'
import { cappedDpr, useActive, useLatest, usePrefersReducedMotion } from '../../field/hooks'
import { buildGlyphAtlas } from '../glyphAtlas'
import type { PrismValues } from '../settings'
import { createParticles, particleUniform, stepParticles, type Hole } from './physics'
import { TRAIL_LEN, fragment, vertex } from './shader'

export const SINGULARITY_V2_SETTINGS: PrismValues = {
  palette: 'sage-prism',
  charset: 'prism',
  cellSize: 17,
  asciiIntensity: 1.4,
  prismGlow: 1.05,
  backlight: 0.58,
  lensMass: 1.0,
  speed: 0.8,
  wake: 1.0,
  gravity: 1.0,
  pull: 1.0,
  bursts: true,
  burstEvery: 11,
  grain: 0.115,
  grid: 0.14,
  badge: true,
  edge: 'clean',
}

const PALETTE_INDEX: Record<string, number> = { prism: 0, sage: 1, ghost: 2, 'sage-prism': 3 }
const EDGE_INDEX: Record<string, number> = { clean: 0, dither: 1, fade: 2 }
const NAV_H = 80
const BURST_LIFE = 2.2 // sim seconds

interface Props {
  values?: PrismValues
  reducedMotion?: boolean
  lab?: boolean
  /** Keeps the WebGL canvas deferred until the home page's A/B assignment resolves. */
  suppressCanvas?: boolean
}

/** Where the hole sits. Desktop matches v1; below lg it goes in the space above the copy. */
function placeHole(width: number, height: number, copyTop: number, mass: number): Hole & { taper: number } {
  if (width >= 1024) {
    const rs = Math.min(Math.max(Math.min(height * 0.16, width * 0.095), 68), 126) * mass
    return { x: width * 0.7, y: height * 0.51, rs, taper: 0 }
  }
  const zoneTop = NAV_H
  const zoneBottom = Math.max(zoneTop + 160, copyTop - 24)
  const zone = zoneBottom - zoneTop
  const rs = Math.min(Math.max(Math.min(width * 0.15, zone * 0.2), 40), 96) * mass
  return { x: width * (width >= 640 ? 0.6 : 0.58), y: zoneTop + zone * 0.5, rs, taper: 1 }
}

export default function SingularityHero({ values, reducedMotion: forcedReduced, lab = false, suppressCanvas = false }: Props) {
  const merged: PrismValues = { ...SINGULARITY_V2_SETTINGS, ...values }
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

  const vRef = useLatest(merged)
  const rmRef = useLatest(reducedMotion)
  const activeRef = useLatest(active)
  const pausedRef = useLatest(paused)

  useEffect(() => {
    const root = document.documentElement
    const prev = root.dataset.heroTheme
    root.dataset.heroTheme = 'dark'
    return () => {
      if (prev) root.dataset.heroTheme = prev
      else delete root.dataset.heroTheme
    }
  }, [])

  const charsetKey = String(merged.charset ?? 'prism')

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
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && process.env.NODE_ENV !== 'production') {
        console.error(gl.getShaderInfoLog(sh))
      }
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

    const buf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'aPos')

    const U = (name: string) => gl.getUniformLocation(prog, name)
    const loc = {
      res: U('uRes'),
      dpr: U('uDpr'),
      time: U('uTime'),
      cell: U('uCell'),
      origin: U('uOrigin'),
      ascii: U('uAscii'),
      glow: U('uGlow'),
      backlight: U('uBacklight'),
      hole: U('uHole'),
      taper: U('uLensTaper'),
      mist: U('uMist'),
      grain: U('uGrain'),
      grid: U('uGrid'),
      wake: U('uWake'),
      palette: U('uPalette'),
      edge: U('uEdge'),
      pointer: U('uPointer'),
      trail: U('uTrail'),
      feed: U('uFeed'),
      burst: U('uBurst'),
      burstShape: U('uBurstShape'),
      atlas: U('uAtlas'),
      reduced: U('uReduced'),
    }

    const atlasTex = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, atlasTex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    let alive = true
    const uploadAtlas = () => {
      if (!alive) return
      const font = getComputedStyle(document.body).fontFamily
      const { canvas: atlasCanvas } = buildGlyphAtlas(charsetKey, font)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, atlasTex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas)
    }
    uploadAtlas()
    document.fonts?.ready.then(uploadAtlas)

    // --- Simulation state ---
    const particles = createParticles(TRAIL_LEN)
    const trailFlat = new Float32Array(TRAIL_LEN * 4)
    const pointerTarget = { x: 0, y: 0 }
    const pointerSmooth = { x: 0, y: 0 }
    const pointerPx = { x: 0, y: 0, active: false }
    let last = { x: 0, y: 0, t: 0, has: false }
    let feed = 0
    let simTime = 0
    let physTime = 0 // real seconds: the fall feels the same at any orbit speed
    let lastFrame = performance.now()
    let nextBurst = 3.5 + Math.random() * 2.5
    const burst = { angle: 0, born: -99, strength: 0, reach: 2, tilt: 0, width: 1, counter: 0, flash: 0.5, life: 2.2 }

    let width = 1
    let height = 1
    let dpr = 1
    let originX = 16
    let hole = { x: 0, y: 0, rs: 80, taper: 0 }

    const measure = () => {
      const rect = section.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = cappedDpr(2)
      const pw = Math.round(width * dpr)
      const ph = Math.round(height * dpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
      if (probeRef.current) originX = Math.max(0, probeRef.current.getBoundingClientRect().left - rect.left)
      const copyTop = copyRef.current ? copyRef.current.getBoundingClientRect().top - rect.top : height * 0.5
      hole = placeHole(width, height, copyTop, Number(vRef.current.lensMass ?? 1))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(section)
    if (copyRef.current) ro.observe(copyRef.current)

    // Reuse a free slot; if all are busy, take the oldest one still outside the horizon.
    const emit = (x: number, y: number, vx: number, vy: number, strength: number) => {
      let slot = particles.find(p => !p.alive)
      if (!slot) {
        slot = particles.reduce((a, b) => (b.absorbed < 0 && b.born < a.born ? b : a), particles[0])
      }
      Object.assign(slot, { x, y, vx, vy, born: physTime, strength, absorbed: -1, alive: true })
    }

    const local = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width, h: rect.height }
    }

    const onMove = (e: PointerEvent) => {
      const { x, y, w, h } = local(e)
      pointerTarget.x = (x / Math.max(1, w)) * 2 - 1
      pointerTarget.y = (y / Math.max(1, h)) * 2 - 1
      pointerPx.x = x
      pointerPx.y = y
      pointerPx.active = true
      if (rmRef.current || pausedRef.current) return
      const now = performance.now() / 1000
      const dist = last.has ? Math.hypot(x - last.x, y - last.y) : 14
      if (dist >= 10) {
        const dt = last.has ? Math.max(0.008, now - last.t) : 0.016
        // Inherit a little of the pointer's velocity so a fast flick throws the trail.
        const k = 0.22
        const vx = last.has ? Math.max(-500, Math.min(500, ((x - last.x) / dt) * k)) : 0
        const vy = last.has ? Math.max(-500, Math.min(500, ((y - last.y) / dt) * k)) : 0
        emit(x, y, vx, vy, Math.min(1, 0.45 + dist / 45))
        last = { x, y, t: now, has: true }
      }
    }

    // Touch has no hover: a tap drops a small cloud of energy the hole then swallows.
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || rmRef.current || pausedRef.current) return
      const { x, y } = local(e)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + Math.random() * 0.6
        const sp = 40 + Math.random() * 70
        emit(x + Math.cos(a) * 6, y + Math.sin(a) * 6, Math.cos(a) * sp, Math.sin(a) * sp, 0.7 + Math.random() * 0.3)
      }
    }

    const onLeave = () => {
      pointerTarget.x = 0
      pointerTarget.y = 0
      pointerPx.active = false
      last.has = false
    }

    section.addEventListener('pointermove', onMove, { passive: true })
    section.addEventListener('pointerdown', onDown, { passive: true })
    section.addEventListener('pointerleave', onLeave)
    section.addEventListener('pointercancel', onLeave)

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
      const speed = Number(v.speed ?? 0.8)

      if (!reduced && !isPaused) {
        const sdt = dt * speed
        simTime += sdt
        const ease = 1 - Math.exp(-dt * 4.5)
        pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * ease
        pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * ease

        physTime += dt
        const fed = stepParticles(particles, dt, physTime, hole, pointerPx, {
          gravity: Number(v.gravity ?? 1),
          pull: Number(v.pull ?? 1),
        })
        feed = Math.min(1, feed * Math.exp(-dt * 2.2) + fed * 0.12)

        if (Boolean(v.bursts ?? true) && simTime >= nextBurst) {
          burst.angle = Math.random() * Math.PI * 2
          burst.born = simTime
          // Size, direction and shape all vary so no two look alike.
          const size = Math.random()
          burst.strength = 0.55 + Math.random() * 0.45
          burst.reach = 0.9 + size * 2.4
          burst.width = 0.6 + Math.random() * 0.9
          burst.tilt = (Math.random() - 0.5) * 1.3
          burst.counter = Math.random() < 0.35 ? 0.25 + Math.random() * 0.4 : 0
          burst.flash = 0.25 + Math.random() * 0.6
          burst.life = BURST_LIFE * (0.65 + size * 0.7)
          const every = Number(v.burstEvery ?? 11)
          // Spread wide (and sometimes two close together) so the rhythm can't be learned.
          nextBurst = simTime + every * (Math.random() < 0.15 ? 0.15 + Math.random() * 0.2 : 0.4 + Math.random() * 1.3)
        }
      } else if (reduced) {
        simTime = 1.8
        pointerSmooth.x = 0
        pointerSmooth.y = 0
        feed = 0
      }

      for (let i = 0; i < TRAIL_LEN; i++) {
        const u = reduced ? ([0, 0, 0, 0] as const) : particleUniform(particles[i], physTime, hole)
        trailFlat.set(u, i * 4)
      }
      const burstAge = (simTime - burst.born) / burst.life
      const burstOn = !reduced && burstAge >= 0 && burstAge < 1

      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.useProgram(prog)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, atlasTex)
      gl.uniform1i(loc.atlas, 0)

      const desktop = width >= 1024
      gl.uniform2f(loc.res, width, height)
      gl.uniform1f(loc.dpr, dpr)
      gl.uniform1f(loc.time, simTime)
      gl.uniform1f(loc.cell, Number(v.cellSize ?? 17))
      gl.uniform2f(loc.origin, originX, 0)
      gl.uniform1f(loc.ascii, Number(v.asciiIntensity ?? 1.4))
      gl.uniform1f(loc.glow, Number(v.prismGlow ?? 1.05))
      gl.uniform1f(loc.backlight, Number(v.backlight ?? 0.58))
      gl.uniform3f(loc.hole, hole.x, hole.y, hole.rs)
      gl.uniform1f(loc.taper, hole.taper)
      gl.uniform2f(loc.mist, desktop ? width * 0.36 : hole.x - hole.rs, desktop ? height * 0.58 : hole.y + hole.rs)
      gl.uniform1f(loc.grain, Number(v.grain ?? 0.115))
      gl.uniform1f(loc.grid, Number(v.grid ?? 0.14))
      gl.uniform1f(loc.wake, Number(v.wake ?? 1))
      gl.uniform1i(loc.palette, PALETTE_INDEX[String(v.palette ?? 'sage-prism')] ?? 3)
      gl.uniform1i(loc.edge, EDGE_INDEX[String(v.edge ?? 'clean')] ?? 0)
      gl.uniform2f(loc.pointer, pointerSmooth.x, pointerSmooth.y)
      gl.uniform4fv(loc.trail, trailFlat)
      gl.uniform1f(loc.feed, feed)
      gl.uniform4f(loc.burst, burst.angle, burstOn ? burstAge : 1, burstOn ? burst.strength : 0, burst.reach)
      gl.uniform4f(loc.burstShape, burst.tilt, burst.width, burst.counter, burst.flash)
      gl.uniform1f(loc.reduced, reduced ? 1 : 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerdown', onDown)
      section.removeEventListener('pointerleave', onLeave)
      section.removeEventListener('pointercancel', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.deleteTexture(atlasTex)
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
    }
    // Render loop reads live params from refs; rebuild GPU resources only when the charset or readiness changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charsetKey, suppressCanvas])

  const showBadge = Boolean(merged.badge ?? true)
  const accentText = '#7CE3B8'

  return (
    <section
      ref={sectionRef}
      data-dark-hero="true"
      className={`relative ${lab ? '-mt-20' : ''} overflow-hidden text-[#F4F6FA]`}
      style={{
        background: glFailed ? 'radial-gradient(ellipse at 60% 30%, #243850 0%, #091322 48%, #04070D 100%)' : '#04070D',
        minHeight: 'calc(clamp(620px, 84vh, 840px) + 80px)',
        touchAction: 'pan-y pinch-zoom',
      }}
    >
      {!glFailed && !suppressCanvas && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" aria-hidden />}

      {/* Below lg the copy sits at the bottom: the scrim darkens only there, leaving the hole above clear. */}
      <div
        className="absolute inset-0 pointer-events-none lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(4,7,13,0.10) 0%, rgba(4,7,13,0.18) 42%, rgba(4,7,13,0.62) 62%, rgba(4,7,13,0.78) 100%)',
        }}
        aria-hidden
      />

      <div className="lattice absolute inset-x-0 top-0 h-0 pointer-events-none" aria-hidden>
        <div ref={probeRef} className="w-full h-0" />
      </div>

      <div
        className="relative z-10 lattice flex flex-col justify-between min-h-[calc(clamp(620px,84vh,840px)+80px)] pt-32 pb-20 lg:pt-36 lg:pb-24"
        style={{ fontFamily: 'var(--font-ibm-plex-mono)' }}
      >
        <div ref={copyRef} className="mt-auto lg:my-auto w-full lg:w-[round(calc((100%-11*16px)/12*8+7*16px),1px)]">
          {showBadge && (
            <div className="inline-flex items-center gap-2 sm:gap-2.5 px-3 sm:px-3.5 py-1.5 mb-7 rounded-full border border-white/15 bg-[#050C0D]/55 backdrop-blur-md text-[clamp(8px,2.6vw,10px)] sm:text-[11px] leading-none tracking-normal sm:tracking-[0.05em] text-white/80">
              <span
                className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: accentText, boxShadow: `0 0 8px ${accentText}` }}
                aria-hidden
              />
              <span>Product Design · Apps · Audits · Consulting</span>
            </div>
          )}

          <h1 className="font-mono font-normal tracking-[-0.03em] text-[clamp(32px,3.9vw,54px)] leading-[1.08] text-white">
            <span className="block">Intelligent</span>
            <span className="block sm:whitespace-nowrap">
              <span style={{ color: accentText, textShadow: `0 0 28px ${accentText}44` }}>Systems</span> Designer.
            </span>
          </h1>

          <p className="mt-6 font-mono text-[13.5px] md:text-[14px] leading-[1.65] text-white/75 max-w-[74ch]">
            {copy.headline[1]}.
            <br className="hidden lg:block" /> {copy.subhead[0]}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href={copy.cta.href}
              className="hero-cta group inline-flex items-center justify-between gap-5 px-6 py-3 rounded-full bg-[#F7F5F0] text-[#070B14] hover:bg-[#7BE2B8] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BE2B8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04070D]"
            >
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em]">{copy.cta.label}</span>
              <svg className="hero-cta-arrow w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M17 8l4 4m0 0l-4 4m4-4H3" />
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
      </div>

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
              {paused ? <path d="M1.5 0.5 L9 5 L1.5 9.5 Z" /> : <path d="M1 0.5 H3.6 V9.5 H1 Z M6.4 0.5 H9 V9.5 H6.4 Z" />}
            </svg>
            <span>{paused ? 'Paused' : 'Live'}</span>
          </button>
        </div>
      )}
    </section>
  )
}
