import test from 'node:test'
import assert from 'node:assert/strict'
import { PlaneFlow } from '../src/fluids/plane'
import { sample, vent, exchange, nozzle, stride, side, type Input } from '../src/fluids/field'
const source: Input = {
  x: 0,
  y: 0.5,
  z: 0,
  axis: [0, 0, 1],
  jet: 4,
  hot: 100,
  smoke: 1,
  vapor: 0.4,
  door: false,
  window: false,
  mask: 0,
  profile: 1,
  generation: 0,
  steps: 1,
}
test('projekcja ciśnienia zmniejsza dywergencję i zachowuje zerowy przepływ przez ściany', () => {
  const f = new PlaneFlow()
  const i = 6 * (64 + 64 * f.n)
  f.velocity[i] = 4
  const before = f.divergence()
  f.project()
  assert.ok(f.divergence() < 0.2 * before)
  for (let j = 0; j < f.n; j++) {
    assert.equal(f.velocity[6 * (j * f.n + f.n - 1)], 0)
    assert.equal(f.velocity[6 * ((f.n - 1) * f.n + j) + 2], 0)
  }
  assert.deepEqual(exchange(f.read()), { out: 0, inflow: 0, momentum: 0 })
})
test('otwory respektują wysokość, stronę i stan konstrukcji', () => {
  assert.ok(!vent(source, -2.9, 1, 1.5))
  assert.ok(vent({ ...source, door: true }, -2.9, 1, 1.5))
  assert.ok(!vent({ ...source, door: true }, -2.9, 2.7, 1.5))
  assert.ok(vent({ ...source, window: true }, -0.6, 1.4, -2.9))
  assert.ok(!vent({ ...source, window: true }, -0.6, 0.2, -2.9))
  assert.ok(vent({ ...source, mask: 512 }, 0, 3.1, 0))
})
test('transport ciepła, wilgoci i dymu, wypór oraz strumienie w otwartych drzwiach', () => {
  const f = new PlaneFlow()
  const s = { ...source, door: true, x: -2.3, z: 1.5, axis: [-1, 0, 0] as [number, number, number] }
  for (let i = 0; i < 32; i++) f.step(s)
  const data = f.read()
  assert.ok(data.every(Number.isFinite))
  const budget = exchange(data)
  assert.ok(budget.momentum > 0 && budget.out + budget.inflow > 0)
  const a = sample({ data, depth: 1, size: 128, fallback: false, generation: 0 }, -2.7, 1.4, 1.5)!
  assert.ok(a.y > 0 && a.heat > 0 && a.smoke > 0 && a.vapor > 0)
  assert.ok(Math.abs(a.vapor / a.smoke - 0.4) < 0.001)
})
test('próbkowanie naroży objętości i obrót dyszy', () => {
  const data = new Float32Array(side ** 3 * stride)
  data[data.length - stride] = 7
  const f = { data, depth: side, size: 64, generation: 1, fallback: false }
  assert.equal(sample(f, 3, 3.2, 3)?.x, 7)
  assert.equal(sample(f, 3, 0, 3)?.x, 0)
  assert.equal(sample(f, 3.1, 0, 0), undefined)
  const a = nozzle(new Float32Array([0, 0, 0, 0, Math.SQRT1_2, 0, Math.SQRT1_2]))
  assert.ok(Math.abs(a[0] - 1) < 0.00001)
})
test('bez źródła spoczynek jest rozwiązaniem stałym', () => {
  const f = new PlaneFlow()
  f.step({ ...source, jet: 0, hot: 0, vapor: 0, smoke: 0 })
  assert.ok(f.read().every((x) => x === 0))
})
