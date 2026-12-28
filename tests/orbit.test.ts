import test from 'node:test'
import assert from 'node:assert/strict'
import { OrbitalFlight, elements, aero } from '../src/workers/orbitalFlight'
import { muzzle, radius, mu } from '../src/workers/rk4Ballistics'

const r = radius + 400000
const speed = Math.sqrt(mu / r)
test('orbita kołowa 400 km wraca po okresie Keplera i zachowuje nachylenie', () => {
  const f = new OrbitalFlight()
  f.launch(speed, 0, 51.6, 400000)
  const period = 2 * Math.PI * Math.sqrt(r ** 3 / mu)
  const start = elements(f.r, f.velocity)
  assert.ok(Math.abs(start.period! - period) < 1e-6)
  assert.ok(Math.abs(start.inclination - 51.6) < 1e-6)
  for (let i = 0; i < 24000; i++) f.advance(period / 24000, 1200)
  const end = elements(f.r, f.velocity)
  assert.ok(Math.hypot(f.r[0], f.r[1] - r, f.r[2]) < 0.01)
  assert.ok(Math.abs(end.epsilon / start.epsilon - 1) < 1e-9)
  assert.ok(
    end.e < 1e-9 && Math.abs(end.peri - 400000) < 0.01 && Math.abs(end.apo! - 400000) < 0.01,
  )
})
test('elipsa i hiperbola mają różne parametry i różny znak energii', () => {
  const ellipse = elements([0, r, 0], [-1.1 * speed, 0, 0])
  assert.ok(ellipse.epsilon < 0 && ellipse.apo! > ellipse.peri)
  assert.ok(Math.abs(ellipse.e - 0.21) < 1e-9)
  const open = elements([0, r, 0], [-1.5 * speed, 0, 0])
  assert.ok(open.epsilon > 0 && open.e > 1)
  assert.equal(open.period, null)
  assert.equal(open.apo, null)
})
test('ciepło odpowiada udziałowi pracy oporu w stracie energii mechanicznej', () => {
  const f = new OrbitalFlight()
  f.launch(6000)
  const before = elements(f.r, f.velocity)
  let heat = 0
  for (let i = 0; i < 500; i++) heat += f.advance(0.0005, 1200)
  const loss = (before.epsilon - elements(f.r, f.velocity).epsilon) * 1200
  assert.ok(loss > 0 && Math.abs(heat / loss - 0.02) < 1e-8)
  assert.ok(aero(0, 6000).heat > aero(30000, 6000).heat)
  assert.equal(aero(0, 0).heat, 0)
})
test('start 3D z 5 i 90 m bez kalibracji pola oporu pozostaje stabilny po zmniejszeniu kroku', () => {
  for (const depth of [5, 90]) {
    function run(dt: number) {
      const f = new OrbitalFlight()
      f.launch(muzzle(depth, 1.1e16, 1200))
      let max = 0
      while (f.flying && f.time < 200) {
        f.advance(dt, 1200)
        max = Math.max(max, f.h)
      }
      assert.ok(max > 0 && Number.isFinite(max) && !f.flying)
      assert.ok(f.r[0] < 0 && f.r[2] > 0 && f.v === 0)
      return max
    }
    assert.ok(Math.abs(run(0.01) - run(0.005)) < 1)
  }
})
