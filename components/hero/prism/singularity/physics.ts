/**
 * Trail physics for the Singularity v2 hero. Each pointer-trail point is a particle with
 * velocity; the event horizon pulls every particle in, the pointer pulls nearby particles
 * towards itself, and the horizon always wins: its pull grows with a particle's age while
 * the pointer's fades, so a trail left alone spirals in and dies at the horizon.
 *
 * Pure and DOM-free so it can be tested with `node --test` and tuned numerically.
 */

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  /** Simulation time the particle was emitted (s). */
  born: number
  /** 0..1 brightness from how fast the pointer moved when it was emitted. */
  strength: number
  /** Simulation time it crossed the horizon, or -1 while still outside. */
  absorbed: number
  alive: boolean
}

export interface Hole {
  x: number
  y: number
  /** Event horizon radius (CSS px). */
  rs: number
}

export interface PointerState {
  x: number
  y: number
  active: boolean
}

export interface PhysicsParams {
  /** Horizon gravity multiplier. */
  gravity: number
  /** Pointer pull multiplier (0 switches it off). */
  pull: number
}

/** Seconds a particle takes to fade once it crosses the horizon. */
export const DISSOLVE = 0.42
/** Hard ceiling so nothing lingers forever if a particle slips into a stable orbit. */
export const MAX_AGE = 14
/** Radius of the pointer's pull (CSS px). */
export const PULL_RADIUS = 240

const SWIRL = 0.42 // tangential share of gravity, gives the accretion spiral
const SWIRL_LIFE = 2.2 // seconds for the swirl to fall to 1/e
const DRAG = 0.55 // per-second velocity damping: bleeds angular momentum so orbits decay
const AGE_RAMP = 0.85 // gravity grows by this share per second of age
const PULL_DECAY = 2.6 // seconds for the pointer's hold on a particle to fall to 1/e

export function createParticles(n: number): Particle[] {
  return Array.from({ length: n }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    born: -99,
    strength: 0,
    absorbed: -1,
    alive: false,
  }))
}

/** Gravity acceleration magnitude at distance r for a particle of the given age (px/s²). */
export function gravityAt(r: number, rs: number, age: number, gravity: number): number {
  const rr = Math.max(r, rs * 0.6)
  return gravity * 9 * rs * Math.pow(rs / rr, 1.2) * (1 + AGE_RAMP * age)
}

/** Pointer acceleration magnitude at distance d for a particle of the given age (px/s²). */
export function pullAt(d: number, age: number, pull: number): number {
  const q = d / PULL_RADIUS
  // Zero at the pointer itself, peaks around 0.7R, gone by ~2R.
  return pull * 1500 * q * Math.exp(-q * q) * Math.exp(-age / PULL_DECAY)
}

/**
 * Advances every live particle by dt. Returns the energy that crossed the horizon this step
 * (the hero uses it to brighten the photon ring briefly as the hole "feeds").
 */
export function stepParticles(
  ps: Particle[],
  dt: number,
  now: number,
  hole: Hole,
  pointer: PointerState,
  params: PhysicsParams,
): number {
  let fed = 0
  const damp = Math.exp(-DRAG * dt)
  for (const p of ps) {
    if (!p.alive) continue
    const age = now - p.born

    if (p.absorbed >= 0) {
      // Inside: fall the rest of the way to the centre while fading out.
      p.x += (hole.x - p.x) * Math.min(1, dt * 7)
      p.y += (hole.y - p.y) * Math.min(1, dt * 7)
      if (now - p.absorbed >= DISSOLVE) p.alive = false
      continue
    }
    if (age > MAX_AGE) {
      p.alive = false
      continue
    }

    let dx = hole.x - p.x
    let dy = hole.y - p.y
    const r = Math.hypot(dx, dy) || 0.001
    dx /= r
    dy /= r
    const g = gravityAt(r, hole.rs, age, params.gravity)
    // Radial pull plus a tangential share (counter-clockwise on screen) for the spiral.
    // The swirl fades with age so no orbit is stable: every particle ends up falling in.
    const swirl = SWIRL * Math.exp(-age / SWIRL_LIFE)
    let ax = dx * g + -dy * g * swirl
    let ay = dy * g + dx * g * swirl

    if (pointer.active && params.pull > 0) {
      const mx = pointer.x - p.x
      const my = pointer.y - p.y
      const d = Math.hypot(mx, my) || 0.001
      const a = pullAt(d, age, params.pull)
      ax += (mx / d) * a
      ay += (my / d) * a
    }

    p.vx = (p.vx + ax * dt) * damp
    p.vy = (p.vy + ay * dt) * damp
    // Never let a fast particle tunnel past the horizon in one step.
    const maxStep = hole.rs * 0.5
    let sx = p.vx * dt
    let sy = p.vy * dt
    const s = Math.hypot(sx, sy)
    if (s > maxStep) {
      sx *= maxStep / s
      sy *= maxStep / s
    }
    p.x += sx
    p.y += sy

    if (Math.hypot(hole.x - p.x, hole.y - p.y) <= hole.rs) {
      p.absorbed = now
      fed += p.strength
    }
  }
  return fed
}

/**
 * Shader-facing view of a particle: x, y, spread (0..1, grows with age, collapses near the
 * horizon as tidal stretching thins it), energy (0..1, fades in, flares at the horizon, dies).
 */
export function particleUniform(p: Particle, now: number, hole: Hole): [number, number, number, number] {
  if (!p.alive) return [0, 0, 0, 0]
  const age = now - p.born
  const r = Math.hypot(p.x - hole.x, p.y - hole.y)
  const near = Math.exp(-Math.max(0, r - hole.rs) / (hole.rs * 0.9)) // 1 at the horizon
  const grow = Math.min(1, age / 1.2)
  const spread = grow * (1 - near * 0.8)
  const fadeIn = Math.min(1, age / 0.08)
  let energy = p.strength * fadeIn * (1 + near * 0.6)
  if (p.absorbed >= 0) {
    const k = Math.min(1, (now - p.absorbed) / DISSOLVE)
    energy *= (1 - k) * (1 - k)
  }
  return [p.x, p.y, spread, Math.min(1.4, energy)]
}
