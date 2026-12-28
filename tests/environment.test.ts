import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aquifer,
  layerAt,
  strata,
  curve,
  elevation,
  surface,
  verticalMetres,
  horizontalMetres,
} from '../src/core/geology'
import { ContinentalFlight } from '../src/workers/rk4Ballistics'

test('granice warstw geologicznych mają wspólną definicję', () => {
  assert.equal(layerAt(0), strata[0])
  for (let i = 1; i < strata.length; i++) {
    const depth = strata[i - 1].base
    assert.equal(layerAt(depth - 0.0001), strata[i - 1])
    assert.equal(layerAt(depth), strata[i])
  }
  assert.equal(layerAt(aquifer).name, 'Warstwa wodonośna')
})

test('kontynent ma wybrzeże, góry, lodowiec i krzywiznę, a trasa leży na lądzie', () => {
  assert.ok(elevation(55, -12) > 700 && elevation(-62, -10) > 400)
  assert.ok(elevation(0, 30) < 0)
  assert.equal(curve(80, 0), curve(-80, 0))
  assert.ok(curve(80, 0) < curve(40, 0))
  for (let i = -90; i <= 90; i++) {
    assert.ok(elevation(i, 0) > 0)
    assert.ok(Math.abs((surface(i, 0) - curve(i, 0)) * verticalMetres - elevation(i, 0)) < 1e-8)
  }
})

test('opór zmniejsza prędkość, a większa masa ogranicza hamowanie', () => {
  const light = new ContinentalFlight(),
    heavy = new ContinentalFlight(),
    powered = new ContinentalFlight()
  light.tick(0.1, 600, 0)
  heavy.tick(0.1, 1800, 0)
  powered.tick(0.1, 600, 1.875e13)
  assert.ok(light.horizontalSpeed < heavy.horizontalSpeed && heavy.horizontalSpeed < 1500)
  assert.ok(powered.horizontalSpeed > light.horizontalSpeed)
  assert.ok(Math.abs(light.distance - (light.x + 82) * horizontalMetres) < 1e-6)
})

test('droga rośnie po przejściu przez brzeg mapy, lot nie przenika terenu', () => {
  const f = new ContinentalFlight()
  for (let i = 0; i < 1200; i++) {
    const before = f.distance
    f.tick(0.016, 1200, 1.875e13)
    assert.ok(f.vertical.h >= f.ground && f.distance > before)
    assert.ok(f.x >= -90 && f.x <= 90)
  }
  assert.ok(f.distance > 180 * horizontalMetres)
  const before = JSON.stringify(f)
  f.tick(0, 1200, 1.875e13)
  assert.equal(JSON.stringify(f), before)
})
