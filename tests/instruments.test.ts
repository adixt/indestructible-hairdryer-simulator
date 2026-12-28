import test from 'node:test'
import assert from 'node:assert/strict'
import { ambient, sigma, wien } from '../src/core/thermodynamics'
import { initial } from '../src/core/state'
import { parts } from '../src/core/parts'
import { side, stride } from '../src/fluids/field'
import { T, surfaceK } from '../src/workers/protocol'
import { apparent, iron, spectrum, section, record, csv } from '../src/science/instruments'

test('grey surface reflects ambient radiation and saturates the palette only', () => {
  assert.equal(apparent(900, 1), 900)
  assert.equal(apparent(900, 0), ambient)
  assert.ok(apparent(900, 0.3) < apparent(900, 0.7))
  assert.equal(iron(900, 0), iron(ambient, 1))
  assert.equal(iron(5000, 1), 0xffffaa)
})
test('spectrometer peak follows Wien and integral matches grey-body exitance', () => {
  for (const k of [300, 1200, 6000]) {
    const peak = wien(k)
    const f = (nm: number) => spectrum(k, nm, 0.6)
    assert.ok(f(peak) > f(peak * 0.99) && f(peak) > f(peak * 1.01))
    let integral = 0
    for (let i = 0; i < 10000; i++) {
      const nm = 10 ** ((i + 0.5) / 1000)
      integral += (f(nm) * nm * Math.LN10) / 1e6
    }
    assert.ok(Math.abs(integral / (0.6 * sigma * k ** 4) - 1) < 1e-6)
  }
})
test('CFD sections preserve axes, pressure sign and 2D fallback', () => {
  const data = new Float32Array(side ** 3 * stride)
  const frame = { data, depth: side, generation: 0, size: 64, fallback: false }
  assert.equal(section(frame, 'xy', 1, true).max, 0)
  for (let i = 0; i < side ** 3; i++) data[i * stride + 6] = i - 10
  assert.equal(section(frame, 'xz', 2, false).values[19], 3 + 16 + 512 - 10)
  assert.equal(section(frame, 'xy', 2, false).values[19], 3 + 32 + 256 - 10)
  assert.equal(section(frame, 'zy', 2, false).values[19], 2 + 48 + 256 - 10)
  assert.equal(section({ ...frame, depth: 1 }, 'zy', 2, false).values[0], -10)
  assert.ok(section(frame, 'xz', 0, true).values[0] > 0)
  data[stride + 3] = 100
  assert.ok(section(frame, 'xz', 0, true).values[0] < 0)
})
test('telemetry avoids double counting intercepted heat and quotes CSV fields', () => {
  assert.ok(surfaceK + parts.length <= T.Temp)
  const b = new Float32Array(T.Count)
  b[T.InputJ] = 100
  b[T.FireJ] = 10
  b[T.AeroJ] = 15
  b[T.StoredJ] = 94
  b[T.RadiatedJ] = 20
  b[T.ContactJ] = 10
  b[T.InterceptedJ] = 17
  b[T.ResidualJ] = 1
  const row = record(b, { ...initial(), scenario: 'a,"b"' }, 400)
  assert.equal(row.supplied_J, 125)
  assert.equal(row.losses_J, 30)
  assert.equal(row.relative_error, 1 / 125)
  assert.ok(csv([row]).includes('"a,""b"""'))
})
