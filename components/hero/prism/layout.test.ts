import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placeSingularity } from './layout.ts'

test('mobile lens and its bright arcs fit above copy and below navigation', () => {
  for (const [width, height, copyTop] of [[320, 760, 340], [390, 790, 360], [768, 760, 360], [844, 700, 340], [1023, 840, 400]]) {
    for (const mass of [0.6, 1, 1.5]) {
      const { x, y, radius } = placeSingularity(width, height, copyTop, mass)
      assert.ok(y - radius * 2 >= 96, `ring clears nav at ${width}`)
      assert.ok(y + radius * 2 <= copyTop - 24, `ring clears copy at ${width}`)
      assert.ok(x - radius * 2 >= 16 && x + radius * 2 <= width - 16, `ring fits width ${width}`)
      assert.ok(radius >= 24, 'hole stays visually substantial')
    }
  }
})

test('desktop keeps the approved composition', () => {
  for (const [width, height, x, y, radius] of [[1440, 900, 1008, 459, 126], [1024, 700, 716.8, 357, 97.28]]) {
    const actual = placeSingularity(width, height, 200, 1)
    assert.ok(Math.abs(actual.x - x) < .001)
    assert.equal(actual.y, y)
    assert.equal(actual.radius, radius)
  }
})

test('a change in copy position moves the mobile lens with the available space', () => {
  const before = placeSingularity(390, 800, 360, 1)
  const after = placeSingularity(390, 800, 320, 1)
  assert.ok(after.y < before.y)
  assert.ok(after.y + after.radius * 2 <= 296)
})

test('a reserved scrollbar does not switch a desktop CSS layout to mobile lens placement', () => {
  const hole = placeSingularity(1009, 800, 200, 1, true)
  assert.ok(Math.abs(hole.x - 706.3) < .001)
  assert.equal(hole.y, 408)
})
