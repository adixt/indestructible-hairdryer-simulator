import test from 'node:test'
import assert from 'node:assert/strict'
import { materials, sensible, temperature } from '../src/thermodynamics/materials'
import { Sample } from '../src/thermodynamics/sample'
import { gasEnergy, gasTemperature } from '../src/thermodynamics/gas'
import { Coolant, waterDemand } from '../src/thermodynamics/water'
import { ambient, saturation, boilingFlux, sigma } from '../src/core/thermodynamics'
import { ThermalSystem } from '../src/core/thermalSystem'

function near(a: number, b: number, eps = 1e-6) {
  assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`)
}
test('odwracalna całka cp(T) dla całej biblioteki', () => {
  for (const m of Object.values(materials))
    for (const t of [263.15, ambient, 400, m.limit, 2000, 95000])
      near(temperature(m, sensible(m, t)), t)
})
test('topnienie i krzepnięcie aluminium, bez skoku temperatury', () => {
  const s = new Sample('aluminium', 2)
  s.add(2 * s.melting)
  near(s.k, 933.47)
  s.add(397000)
  near(s.k, 933.47)
  near(s.fraction, 0.5)
  s.add(397000)
  near(s.fraction, 1)
  s.add(-595500)
  near(s.fraction, 0.25)
  near(s.k, 933.47)
})
test('1 kg lodu od −10 °C do wody o 20 °C', () => {
  const s = new Sample('ice', 1)
  s.add(20900)
  near(s.k, 273.15)
  s.add(333500 / 2)
  near(s.fraction, 0.5)
  near(s.k, 273.15)
  s.add(333500 / 2 + 83600)
  near(s.k, ambient)
  near(s.h, new Sample('water', 1).h)
})
test('temperatura wrzenia rośnie z ciśnieniem, a strumień zależy od przegrzania', () => {
  near(saturation(), 373.15)
  near(saturation(50000), 354.5, 1.5)
  near(saturation(200000), 393.4, 1.5)
  assert.ok(boilingFlux(405, 101300) > boilingFlux(405, 200000))
  const s = new Sample('water', 1)
  s.add(334400 + 2257000 / 2)
  near(s.k, 373.15)
  near(s.maxHeat(101300), 2257000 / 2)
})
test('odparowanie i odpływ zachowują masę i wymagają ciepła przemiany', () => {
  const w = new Coolant(),
    d = waterDemand(1, 101300)
  near(d.sensible, 334400)
  near(w.pass(1, d.sensible, d.sensible), 0)
  near(w.pass(1, d.sensible + 0.25 * d.latent, d.sensible), 0.25)
  near(w.pass(1, d.total, d.sensible), 1)
  near(w.supplied, w.vapor + w.drain)
  assert.throws(() => w.pass(1, d.total + 1, d.sensible))
})
test('przewodzenie Fouriera i chłodzenie radiacyjno-konwekcyjne', () => {
  const s = new Sample('steel', 1)
  near(s.contact(ambient + 100, 1), (((100 * s.area) / 6) * 45) / 0.02)
  s.add(sensible(materials.steel, 500))
  const q = s.area * (6 * (500 - ambient) + 0.75 * sigma * (500 ** 4 - ambient ** 4))
  near(s.exchange(0.01, 0), -0.01 * q)
  assert.ok(s.k < 500)
})
test('źródło rozlicza ciepło zraszacza, kontakt i straty bez podwójnego liczenia', () => {
  const m = new ThermalSystem()
  m.reset(1200, 1500)
  for (let i = 0; i < 500; i++) m.advance(0.008, 187500, 0.25, true, 101300, 8)
  m.cool(3000, false)
  near(m.coolant.energy, m.water)
  near(m.coolant.vapor + m.coolant.drain, 0.12 * 0.25 * 4)
  assert.ok(m.coolant.vapor > 0)
  near(m.residual, 0, 0.001)
})
test('ciągłość i odwracalność pasm wysokotemperaturowych powietrza', () => {
  for (const t of [293.15, 2499, 2500, 4300, 9000, 9500, 10000, 16000, 25000, 95000])
    near(gasTemperature(gasEnergy(t)), t)
  assert.ok(gasEnergy(9000) > sensible(materials.air, 9000))
})

test('chłodzenie blisko równowagi zgadza się z rozwiązaniem Newtona', () => {
  const s = new Sample('water', 1)
  s.add(4180)
  const coefficient = s.area * (6 + 4 * sigma * s.material.emissivity * ambient ** 3)
  for (let i = 0; i < 1000; i++) s.exchange(1, 0)
  near(s.k - ambient, Math.exp((-coefficient * 1000) / 4180), 0.002)
})
