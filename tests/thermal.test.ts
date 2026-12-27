import test from 'node:test'
import assert from 'node:assert/strict'
import { ThermalSystem } from '../src/core/thermalSystem'
import { SimulationClock } from '../src/core/simulationClock'
import { ambient } from '../src/core/thermodynamics'
import { steps } from '../src/core/state'

test('bilans urządzenia i powietrza dla każdej mocy i skrajnych mas', () => {
  for (const { p } of steps)
    for (const kg of [100, 1200, 5000]) {
      const model = new ThermalSystem()
      model.reset(kg)
      for (let i = 0; i < 250; i++) model.advance(0.008, p, 0.43, i >= 125)
      assert.equal(model.input, 2 * p)
      for (const t of [model.core, model.shell, model.air])
        assert.ok(Number.isFinite(t) && t >= ambient - 1e-8)
      assert.ok(Math.abs(model.residual) < 1e-6 * Math.max(model.input, 1))
      assert.ok(model.radiated >= 0 && model.water >= 0 && model.ventilated >= 0)
    }
})

test('chłodzenie kontaktowe nie pobiera więcej energii niż dostępna w obudowie', () => {
  const m = new ThermalSystem()
  m.reset(1200, ambient + 100)
  // 108 kg of active steel, integral of cp = 470 + 0.16 ΔT
  assert.equal(m.cool(1e9), 108 * (470 * 100 + 0.08 * 100 ** 2))
  assert.equal(m.cool(1e9), 0)
  assert.equal(m.shell, ambient)
  assert.ok(Math.abs(m.residual) < 1e-6)
  m.advance(0.008, 0, 0, false)
  assert.ok(m.shell > ambient && m.core < ambient + 100)
  m.reset(5000)
  assert.equal(m.change, 0)
  assert.equal(m.residual, 0)
})

test('otwarcie wentylacji zmienia temperaturę warstwy powietrza', () => {
  const run = (vent: boolean) => {
    const m = new ThermalSystem()
    for (let i = 0; i < 500; i++) m.advance(0.008, 1875, 0, vent)
    return m
  }
  const a = run(false),
    b = run(true)
  assert.ok(a.air > b.air && a.core > a.shell && b.ventilated > a.ventilated)
})

test('zegar zachowuje resztę i odtwarza ten sam przebieg przy 30, 60 i 144 FPS', () => {
  const run = (fps: number) => {
    const m = new ThermalSystem(),
      clock = new SimulationClock()
    let fine = 120,
      count = 0
    for (let i = 0; i < fps * 2; i++)
      clock.advance(
        1 / fps,
        () => fine > 0,
        (dt) => {
          if (fine > 0) {
            assert.equal(dt, 0.0005)
            fine--
          }
          count++
          m.advance(dt, 187500, 0.12, false)
        },
      )
    assert.equal(m.input, 375000)
    return [count, m.core, m.air, m.shell, m.water]
  }
  assert.deepEqual(run(30), run(60))
  assert.deepEqual(run(60), run(144))
})

test('błędne dane nie zmieniają stanu modelu', () => {
  const m = new ThermalSystem()
  for (const x of [NaN, Infinity, -1]) {
    assert.throws(() => m.advance(0.008, x, 0, false), RangeError)
    assert.throws(() => m.reset(x), RangeError)
    assert.throws(
      () =>
        new SimulationClock().advance(
          x,
          () => false,
          () => {},
        ),
      RangeError,
    )
  }
  assert.equal(m.stored, 0)
})
