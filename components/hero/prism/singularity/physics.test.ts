import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DISSOLVE, createParticles, gravityAt, pullAt, stepParticles, type Hole, type PointerState } from './physics.ts'

const DESKTOP: Hole = { x: 1008, y: 470, rs: 126 }
const MOBILE: Hole = { x: 250, y: 260, rs: 58 }
const OFF: PointerState = { x: 0, y: 0, active: false }

function timeToAbsorb(hole: Hole, x: number, y: number, pointer: PointerState, limit = 20) {
  const ps = createParticles(1)
  Object.assign(ps[0], { x, y, born: 0, strength: 1, alive: true })
  const dt = 1 / 60
  let t = 0
  while (t < limit && ps[0].absorbed < 0) {
    stepParticles(ps, dt, t, hole, pointer, { gravity: 1, pull: 1 })
    t += dt
  }
  return ps[0].absorbed < 0 ? Infinity : t
}

test('a trail left alone is pulled into the hole from anywhere on screen', () => {
  for (const [x, y] of [[500, 400], [60, 860], [1400, 60], [40, 40]]) {
    assert.ok(timeToAbsorb(DESKTOP, x, y, OFF) < 6, `stuck at ${x},${y}`)
  }
  assert.ok(timeToAbsorb(MOBILE, 30, 780, OFF) < 6)
})

test('the pointer holds the trail back but the hole always wins', () => {
  const free = timeToAbsorb(DESKTOP, 150, 150, OFF)
  const held = timeToAbsorb(DESKTOP, 150, 150, { x: 150, y: 150, active: true })
  assert.ok(held > free, 'pointer should delay the fall')
  assert.ok(held < 8, 'pointer must never hold a particle indefinitely')
})

test('the pointer pull fades with age while gravity grows', () => {
  assert.ok(pullAt(170, 4, 1) < pullAt(170, 0, 1) * 0.3)
  assert.ok(gravityAt(400, 126, 4, 1) > gravityAt(400, 126, 0, 1) * 3)
})

test('a particle that crosses the horizon dissolves and dies', () => {
  const ps = createParticles(1)
  Object.assign(ps[0], { x: DESKTOP.x + 130, y: DESKTOP.y, born: 0, strength: 1, alive: true })
  const dt = 1 / 60
  let t = 0
  let fed = 0
  while (t < 4 && ps[0].alive) {
    fed += stepParticles(ps, dt, t, DESKTOP, OFF, { gravity: 1, pull: 1 })
    t += dt
  }
  assert.equal(ps[0].alive, false)
  assert.equal(fed, 1)
  assert.ok(t - ps[0].absorbed >= DISSOLVE - dt)
})
