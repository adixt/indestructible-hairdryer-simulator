import { side, stride } from '../src/fluids/field'
import { ThermalSystem } from '../src/core/thermalSystem'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { initial, steps, samples } from '../src/core/state'
import { actOf, exposure } from '../src/core/scaleDirector'
import { Flight, muzzle, energy, pressure, drag, density } from '../src/workers/rk4Ballistics'
import {
  ambient,
  photosphere,
  regime,
  boilingFlux,
  soundSpeed,
  wien,
} from '../src/core/thermodynamics'
import { Simulation } from '../src/workers/physics'
import {
  T,
  EventBit,
  deposits,
  capacity,
  kinds,
  fractions,
  temperatures,
} from '../src/workers/protocol'
import { yieldStrength } from '../src/workers/breakableStructures'

await R.init()
test('14 stopni mocy, cztery akty i ekspozycja', () => {
  assert.equal(steps.length, 14)
  assert.deepEqual(
    steps.map((_, step) => actOf({ ...initial(), step })),
    [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4],
  )
  let ev = 10
  for (const { p } of steps) {
    assert.ok(exposure(p) >= ev && exposure(p) <= 32)
    ev = exposure(p)
    for (const m of [100, 1200, 5000]) {
      const model = new ThermalSystem()
      model.reset(m)
      model.advance(0.05, p, 0, false)
      const before = model.stored
      assert.ok(Number.isFinite(model.shell) && model.shell >= ambient)
      model.advance(0.05, 0, 0, false)
      assert.ok(model.stored <= before + 1e-6)
    }
  }
  assert.equal(ev, 32)
})
test('Wien, gęstość, strefy Nukiyamy i opóźnienie gromu', () => {
  assert.ok(wien(16000) < 185)
  assert.equal(photosphere(9000, 1e10, 1.225), 0.5)
  assert.ok(photosphere(16000, 1e10, 0.5) > photosphere(16000, 1e10, 1.225))
  assert.deepEqual(
    [330, 390, 410, 460, 870, 1500].map((k) => regime(k)),
    [0, 1, 2, 3, 4, 5],
  )
  assert.ok(boilingFlux(410) > boilingFlux(550))
  assert.ok(Math.abs(2000 / soundSpeed(ambient) - 5.83) < 0.02)
})
test('RK4 z oporem odróżnia strzał z 5 m od ucieczki z 90 m po przejściu atmosfery', () => {
  assert.ok(Math.abs(density(8500) - 1.225 / Math.E) < 1e-8)
  assert.ok(drag(1) > drag(0.2))
  assert.ok(muzzle(90, 1.1e16, 1200) > muzzle(90, 1.1e16, 2400))
  for (const depth of [5, 90]) {
    const f = new Flight(),
      speed = muzzle(depth, 1.1e16, 1200)
    f.launch(speed)
    f.tick(0.016, 1200)
    assert.equal(f.scale, 0.03)
    for (let i = 0; i < 3000 && f.h < 1e5; i++) f.tick(0.016, 1200)
    assert.ok(f.h >= 1e5)
    assert.equal(f.maxQ, pressure(0, speed))
    assert.equal(energy(f.h, f.v) > 0, depth === 90)
    assert.equal(f.v > 11186, depth === 90)
    if (depth === 5) {
      for (let i = 0; i < 10000 && f.flying; i++) f.tick(0.016, 1200)
      assert.equal(f.h, 0)
      assert.equal(f.flying, false)
    }
  }
})
test('Rapier utrzymuje zimne złącza, a gorące pękają przy rozgorzeniu', () => {
  assert.equal(yieldStrength(ambient, 900), 1)
  assert.equal(yieldStrength(1000, 900), 0)
  const s = new Simulation(initial()),
    out = new Float32Array(T.Count)
  for (let i = 0; i < 90; i++) s.tick(0.016, out)
  assert.ok(Math.abs(out[1] - 0.5) < 0.01)
  assert.equal(out[T.Mask], 0)
  s.configure({ ...initial(), step: 4 })
  s.k = 1450
  for (let i = 0; i < 220; i++) s.tick(0.016, out)
  assert.ok(out[T.Mask])
  assert.equal(out[T.Window], 1)
  assert.equal(out[T.Flash], 1)
  assert.ok(out[T.Oxygen] < 20.9)
  assert.ok(out.every(Number.isFinite))
  s.world.free()
})
test('metale przekazują masę raz i zostaje wolfram', () => {
  const s = new Simulation({ ...initial(), step: 5, scenario: 'metals' })
  const out = new Float32Array(T.Count)
  let kg = 0
  const order: number[] = []
  let plateau = false
  for (let i = 0; i < 450; i++) {
    s.tick(0.1, out)
    if (out[fractions + 1] > 0 && out[fractions + 1] < 1) {
      plateau = true
      assert.ok(Math.abs(out[temperatures + 1] - 933.47) < 0.001)
      assert.equal(out[deposits + 1], 0)
    }
    assert.ok(s.thermal.intercepted <= s.thermal.radiated)
    for (let slot = 0; slot < capacity; slot++) {
      kg += out[deposits + slot]
      if (out[deposits + slot]) order.push(slot)
    }
  }
  assert.ok(plateau)
  assert.deepEqual(order, [0, 1, 2])
  assert.equal(kg, 160)
  assert.equal(out[kinds + 3], 6)
  s.world.free()
})
test('zmiana wysokości gruntu i przekroczenie warstwy wodonośnej', () => {
  const s = new Simulation({ ...initial(), step: 6, mass: 4500, scenario: 'china' })
  const out = new Float32Array(T.Count)
  let eruptions = 0
  for (let i = 0; i < 400; i++) {
    if (i % 6 === 0) s.setTerrain(new Float32Array(samples ** 2).fill(-Math.min(5.5, i / 55)))
    s.tick(0.016, out)
    if (out[T.Blast] & EventBit.Steam) eruptions++
  }
  assert.equal(out[T.Erup], 1)
  assert.equal(eruptions, 1)
  s.world.free()
})
test('przejście pokój → ulica zachowuje stan, start przyjmuje parametry pokrętła', () => {
  const s = new Simulation(initial()),
    out = new Float32Array(T.Count)
  s.k = 1200
  s.tick(0.016, out)
  const before = out[T.Temp]
  s.configure({ ...initial(), step: 5 })
  s.tick(0, out)
  assert.equal(out[T.Temp], before)
  s.tick(0.1, out)
  assert.ok(out[T.Temp] >= before)
  s.configure({ ...initial(), step: 13, depth: 5, mass: 1500 })
  s.tick(0, out)
  assert.ok(Math.abs(out[T.V] - muzzle(5, 1.1e16, 1500)) < 0.01)
  assert.equal(out[T.Scale], Math.fround(0.03))
  assert.ok(out[T.Blast] & EventBit.Shock)
  s.world.free()
})
test('balon uwalnia parę, a zraszacz obniża temperaturę', () => {
  const s = new Simulation({ ...initial(), step: 3 })
  const out = new Float32Array(T.Count)
  s.k = 1500
  s.spawn(0)
  let hit = false
  for (let i = 0; i < 40; i++) {
    s.tick(0.016, out)
    if (out[T.Blast] & EventBit.Steam) hit = true
  }
  assert.ok(hit)
  assert.equal(out[T.WaterIn], 4)
  assert.ok(out[T.Vapor] > 0 && out[T.Vapor] < 4)
  assert.ok(Math.abs(out[T.Vapor] + out[T.Drain] - 4) < 1e-5)
  s.configure({ ...initial(), sprinkler: true })
  const before = s.k
  s.tick(0.05, out)
  assert.ok(s.k < before)
  s.world.free()
})

test('odbicia RK4 od lodu, tajgi i skały wykorzystują różne współczynniki pędu', () => {
  const sim = new Simulation({ ...initial(), step: 11 })
  const out = new Float32Array(T.Count)
  const impacts = new Map<number, number>()
  for (let i = 0; i < 570; i++) {
    sim.tick(0.016, out)
    if (out[T.Blast] & EventBit.Impact) impacts.set(out[T.Biome], sim.hops.vertical.v)
    assert.ok(out[T.H] >= 0)
  }
  assert.equal(impacts.size, 3)
  assert.ok(impacts.get(0)! > impacts.get(1)! && impacts.get(1)! > impacts.get(2)!)
  sim.world.free()
})

test('telemetria SI, pauza i bilans po zmianie mocy oraz masy', () => {
  const sim = new Simulation(initial()),
    out = new Float32Array(T.Count)
  try {
    sim.tick(0.016, out)
    assert.equal(out[T.InputJ], 30)
    assert.ok(Math.abs(out[T.Pressure] - 101300) < 1)
    sim.configure({ ...initial(), paused: true })
    sim.tick(0.1, out)
    assert.equal(out[T.InputJ], 30)
    sim.configure({ ...initial(), step: 2 })
    sim.tick(0.016, out)
    assert.equal(out[T.InputJ], 330)
    assert.ok(Math.abs(out[T.ResidualJ]) < 0.001)
    sim.configure({ ...initial(), mass: 100 })
    sim.tick(0, out)
    assert.equal(out[T.InputJ], 0)
    assert.equal(out[T.StoredJ], 0)
  } finally {
    sim.world.free()
  }
})

test('kierunek przepływu CFD wpływa na impuls przedmiotu w Rapier', () => {
  function velocity(wind: number) {
    const s = new Simulation(initial())
    const data = new Float32Array(side ** 2 * stride)
    for (let i = 0; i < data.length; i += stride) data[i] = wind
    s.flow = { data, depth: 1, size: 128, generation: 1, fallback: false }
    s.spawn(2)
    s.tick(0.016, new Float32Array(T.Count))
    const vx = s.objects[0]!.body.linvel().x
    s.world.free()
    return vx
  }
  assert.ok(velocity(5) > velocity(-5))
})

test('bilans wody w scenie po odcięciu zraszacza, pauzie i zmianie masy', () => {
  const settings = { ...initial(), step: 3, sprinkler: true, door: true }
  const s = new Simulation(settings)
  s.k = 873
  const out = new Float32Array(T.Count)
  for (let i = 0; i < 160; i++) {
    if (i === 80) s.configure({ ...settings, sprinkler: false })
    s.tick(0.016, out)
    const total = out[T.Liquid] + out[T.Fog] + out[T.GasWater] + out[T.Outlet] + out[T.Exhausted]
    assert.ok(Math.abs(out[T.WaterIn] - total) < 1e-6)
    assert.ok(Math.abs(out[T.ResidualJ]) < 0.01)
  }
  assert.ok(out[T.Reboiled] > 0 && out[T.Exhausted] > 0)
  const before = out.slice(T.WaterIn)
  s.configure({ ...settings, paused: true })
  s.tick(0.016, out)
  assert.deepEqual(out.slice(T.WaterIn), before)
  s.configure({ ...settings, paused: true, mass: 1300 })
  s.tick(0.016, out)
  assert.equal(out[T.WaterIn] + out[T.Liquid] + out[T.GasWater] + out[T.Exhausted], 0)
  s.world.free()
})

test('zmiana aktu lokalnego zachowuje uszkodzenia, wodę i położenie gruntu', () => {
  const settings = { ...initial(), step: 4, scenario: 'collapse', rain: true }
  const sim = new Simulation(settings)
  const out = new Float32Array(T.Count)
  sim.setTerrain(new Float32Array(samples ** 2).fill(-0.25))
  for (let i = 0; i < 80; i++) sim.tick(0.016, out)
  assert.ok(out[T.Fragments] > 0 && out[T.WaterIn] > 0)
  const before = out.slice()
  sim.configure({ ...settings, step: 5, scenario: '' })
  sim.tick(0, out)
  for (const field of [T.Crater, T.Temp, T.Fuel, T.Fragments, T.Mask, T.WaterIn, T.Liquid])
    assert.equal(out[field], before[field])
  assert.deepEqual(out.slice(T.Debris), before.slice(T.Debris))
  sim.world.free()
})

test('wybór toru przestrzennego, pauza, dopływ ciepła i historyczna armata', () => {
  const settings = { ...initial(), step: 13 }
  const sim = new Simulation(settings)
  const out = new Float32Array(T.Count)
  sim.tick(0.016, out)
  assert.ok(out[T.Spatial] && out[T.AeroJ] > 0 && out[T.MaxStress] === 0)
  assert.ok(Math.abs(out[T.ResidualJ]) / out[T.InputJ] < 1e-8)
  const before = out.slice(T.Spatial, T.Fragments)
  sim.configure({ ...settings, paused: true })
  sim.tick(0.1, out)
  assert.deepEqual(out.slice(T.Spatial, T.Fragments), before)
  sim.world.free()
  const legacy = new Simulation({ ...settings, scenario: 'cannon' })
  legacy.tick(0.016, out)
  assert.equal(out[T.Spatial], 0)
  assert.equal(out[T.AeroJ], 0)
  legacy.world.free()
})
