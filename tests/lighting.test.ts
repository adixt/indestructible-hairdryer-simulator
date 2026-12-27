import test from 'node:test'
import assert from 'node:assert/strict'
import { emission } from '../src/core/incandescence'
import { dryer } from '../src/scenes/models'

test('widmo cieplne przechodzi od czerwieni do bieli i błękitu', () => {
  let last = 0
  for (const k of [300, 800, 1200, 1800, 3000, 6000, 10000]) {
    const rgb = emission(k)
    assert.ok(rgb.every((x) => Number.isFinite(x) && x >= 0))
    assert.ok(Math.max(...rgb) >= last)
    last = Math.max(...rgb)
  }
  assert.ok(Math.max(...emission(300)) < 1e-8)
  const [r, g, b] = emission(1200)
  assert.ok(r > g && g > b)
  const white = emission(6000)
  assert.ok(Math.max(...white) / Math.min(...white) < 1.2)
  assert.ok(emission(10000)[2] > emission(10000)[0])
  assert.deepEqual(emission(95000), emission(20300))
  assert.deepEqual(
    emission(1800, 0.5),
    emission(1800, 1).map((x) => x * 0.5),
  )
})

test('wirnik i grzałka są niezależne od obudowy', () => {
  const { g, rotor, coil, shell } = dryer()
  assert.equal(rotor.parent, g)
  assert.equal(coil.parent, g)
  assert.notEqual(coil.material, shell.material)
  assert.ok(rotor.children.length)
  coil.geometry.computeBoundingSphere()
  assert.ok(coil.geometry.boundingSphere!.radius < 0.34)
})
