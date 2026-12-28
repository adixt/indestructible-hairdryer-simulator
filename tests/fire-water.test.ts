import test from 'node:test'
import assert from 'node:assert/strict'
import { Fire } from '../src/thermodynamics/fire'
import { Coolant, Runoff, waterDemand } from '../src/thermodynamics/water'
import { ThermalSystem } from '../src/core/thermalSystem'
import { ambient, boilingFlux, regime } from '../src/core/thermodynamics'

test('piroliza poprzedza zapłon, a brak tlenu zatrzymuje spalanie', () => {
  const f = new Fire()
  f.step(0.01, ambient, false, 0)
  assert.equal(f.fuel, 6)
  f.step(0.01, 580, false, 0)
  assert.ok(f.gas > 0 && f.char > 0 && f.power === 0)
  f.oxygen = 9
  f.step(0.01, 1100, false, 0)
  assert.equal(f.power, 0)
  for (let i = 0; i < 100; i++) f.step(0.01, 1100, true, 0)
  assert.ok(f.power > 0)
})
test('wyczerpanie paliwa wygasza ogień, ciepło spalania domyka bilans', () => {
  const f = new Fire(),
    t = new ThermalSystem()
  f.fuel = 0.04
  t.reset(1200)
  for (let i = 0; i < 100; i++) {
    f.step(0.01, 1100, true, 0)
    t.warmAir(f.power * 0.01 * 0.22)
    t.advance(0.01, 0, 0, true)
  }
  assert.equal(f.fuel + f.gas + f.power, 0)
  assert.ok(t.combustion > 0 && t.air > ambient && Math.abs(t.residual) < 0.001)
  assert.ok(Math.abs(f.char - 0.04 * 0.22) < 1e-10)
})
test('sadza gromadzi się pod sufitem i wypływa po otwarciu drzwi', () => {
  const f = new Fire()
  let emitted = 0
  for (let i = 0; i < 200; i++) {
    f.step(0.01, 1000, false, 0)
    emitted += f.sootRate * 0.01
  }
  assert.ok(f.upper > f.lower && f.escaped === 0)
  const above = f.upper
  for (let i = 0; i < 300; i++) f.step(0.01, ambient, true, 0)
  assert.ok(f.upper < above * 0.3 && f.escaped > 0)
  assert.ok(Math.abs(f.upper + f.lower + f.escaped - emitted) < 1e-10)
})
test('kałuża spływa, para skrapla się, mgła osiada i bilans masy jest zamknięty', () => {
  const c = new Coolant(),
    r = new Runoff()
  const d = waterDemand(0.1, 101300)
  c.pass(0.1, d.total, d.sensible)
  c.pass(1, 0, 0)
  r.step(0.01, c, 2000, false, 0, 0)
  assert.ok(r.vapor > 0 && r.fog === 0)
  r.step(0.01, c, ambient, false, 0, 0)
  assert.ok(r.fog > 0 && r.latentJ > 0 && r.cells[79] > 0)
  for (let i = 0; i < 600; i++) {
    r.step(0.01, c, ambient, true, 0, 0)
    assert.ok(Math.abs(c.supplied - r.liquid - r.fog - r.vapor - r.exhausted - r.outlet) < 1e-9)
  }
  assert.ok(r.outlet > 0.8 && r.exhausted > 0)
})
test('film Leidenfrosta ogranicza strumień ciepła', () => {
  assert.equal(regime(873), 4)
  assert.ok(boilingFlux(873) < boilingFlux(408))
})
test('parowanie kałuży ograniczają energia i dostępna masa', () => {
  const c = new Coolant(),
    r = new Runoff()
  c.pass(0.1, 0, 0)
  const cost = waterDemand(1, 101300).total
  r.step(0.01, c, 2000, false, 0, 0, 0.03 * cost)
  assert.ok(Math.abs(r.vapor - 0.03) < 1e-10)
  const used = r.step(0.01, c, 2000, false, 0, 0, cost)
  assert.ok(used > 0 && used <= 0.07 * cost + 1e-6)
  assert.ok(Math.abs(r.liquid + r.vapor - 0.1) < 1e-10)
})
