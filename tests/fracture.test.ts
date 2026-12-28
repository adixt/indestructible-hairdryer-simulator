import { sensible } from '../src/thermodynamics/materials'
import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { cuts, parts, glassIndex, fragmentCount } from '../src/core/parts'
import { initial, items } from '../src/core/state'
import { ambient } from '../src/core/thermodynamics'
import { Structure, fracture } from '../src/workers/breakableStructures'
import { Simulation } from '../src/workers/physics'
import { T, widths, heights } from '../src/workers/protocol'

await R.init()
const zero = { x: 0, y: 0, z: 0 }
const axes = ['x', 'y', 'z'] as const
function near(x: number, y: number) {
  assert.ok(Math.abs(x - y) < 1e-5 * Math.max(1, Math.abs(y)), x + ' ≠ ' + y)
}

test('cięcia pokrywają bryłę bez nakładania i zachowują jej objętość', () => {
  for (const [i, cells] of cuts.entries()) {
    const [, , , w, h, d] = parts[i]
    let volume = 0
    for (const [j, c] of cells.entries()) {
      const v = c.size[0] * c.size[1] * c.size[2]
      near(v, c.share * w * h * d)
      volume += v
      c.size.forEach((s, a) =>
        assert.ok(s > 0 && 2 * Math.abs(c.offset[a]) + s <= [w, h, d][a] + 1e-9),
      )
      for (const other of cells.slice(j + 1)) {
        assert.ok(
          c.size.some(
            (s, a) => 2 * Math.abs(c.offset[a] - other.offset[a]) >= s + other.size[a] - 1e-9,
          ),
        )
      }
    }
    near(volume, w * h * d)
  }
})

test('Rapier zachowuje masę, środek masy i pęd obracających się elementów', () => {
  const world = new R.World(zero)
  for (const [i, [x, y, z, w, h, d]] of parts.entries()) {
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setRotation({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 })
        .setAngvel({ x: 0.45, y: -0.33, z: 0.7 })
        .setLinvel(3, -2, 1),
    )
    world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setMass(87), body)
    const mass = body.mass(),
      v = body.linvel(),
      center = body.worldCom()
    near(mass, 87)
    // The chosen quaternion cyclically maps local XYZ to world YZX.
    // Compare intrinsic spin plus orbital angular momentum about the parent COM.
    function angular(b: R.RigidBody, i: number) {
      const a = axes[i],
        u = axes[(i + 1) % 3],
        vAxis = axes[(i + 2) % 3]
      const r = b.worldCom(),
        speed = b.linvel()
      const orbital =
        (r[u] - center[u]) * (speed[vAxis] - v[vAxis]) -
        (r[vAxis] - center[vAxis]) * (speed[u] - v[u])
      return b.principalInertia()[axes[(i + 2) % 3]] * b.angvel()[a] + b.mass() * orbital
    }
    const before = axes.map((_, j) => angular(body, j))
    const shards = fracture(world, body, i, 0.6)
    near(
      shards.reduce((m, b) => m + b.mass(), 0),
      mass,
    )
    for (const a of axes) {
      near(
        shards.reduce((p, b) => p + b.mass() * b.linvel()[a], 0),
        mass * v[a],
      )
      near(shards.reduce((p, b) => p + b.mass() * b.worldCom()[a], 0) / mass, center[a])
    }
    before.forEach((value, j) =>
      near(
        shards.reduce((sum, b) => sum + angular(b, j), 0),
        value,
      ),
    )
    assert.equal(body.isValid(), false)
  }
  world.free()
})

test('chłodzenie nie naprawia złącza, a rozpad nie powiela odłamków', () => {
  const world = new R.World(zero)
  const structure = new Structure(world)
  const glass = structure.pieces[glassIndex]
  for (let i = 0; i < 60; i++) structure.step(0.01, 1e6, 380, zero, 101300)
  const damage = glass.damage
  assert.ok(damage > 0 && glass.strength > 0)
  for (let i = 0; i < 1500; i++) structure.step(0.01, 0, ambient, zero, 101300)
  assert.ok(glass.damage >= damage && glass.strength <= 1 - damage)
  for (let i = 0; i < 100; i++) structure.step(0.01, 1e9, 2000, zero, 240000)
  assert.equal(structure.pieces.flatMap((p) => p.fragments).length, fragmentCount)
  assert.equal(world.bodies.len(), fragmentCount + 1)
  world.free()
})

test('odłamki szyby trafiają do telemetrii i nie zmieniają położenia w pauzie', () => {
  const settings = { ...initial(), scenario: 'collapse', step: 4 }
  const sim = new Simulation(settings),
    out = new Float32Array(T.Count)
  for (let i = 0; i < 100; i++) sim.tick(0.016, out)
  assert.equal(out[T.Window], 1)
  assert.ok(out[T.Fragments] >= cuts[glassIndex].length && out[T.MaxStress] > 0)
  assert.ok(out.every(Number.isFinite))
  const previous = out.slice(T.Fragments)
  sim.configure({ ...settings, paused: true })
  sim.tick(0.016, out)
  assert.deepEqual(out.slice(T.Fragments), previous)
  sim.world.free()
})

test('stal i plastik zmieniają kształt kolizji bez zmiany masy', () => {
  for (const [kind, k] of [
    [4, 1120],
    [8, 480],
  ]) {
    const sim = new Simulation(initial())
    sim.spawn(kind)
    const o = sim.objects[0]!
    o.sample.add(sensible(o.sample.material, k) * o.sample.kg)
    const out = new Float32Array(T.Count)
    for (let i = 0; i < 10; i++) sim.tick(0.016, out)
    const size = o.body.collider(0).halfExtents()
    assert.ok(size)
    assert.ok(size.x > 0.2 && size.y < 0.2)
    near(size.x, 0.2 * out[widths])
    near(size.y, 0.2 * out[heights])
    near(o.body.mass(), items[kind].kg)
    if (kind === 8) {
      o.sample.add(sensible(o.sample.material, 800) * o.sample.kg)
      sim.tick(0.016, out)
      assert.equal(sim.objects[0], undefined)
      assert.ok(sim.fire.gas > 4.9)
    }
    sim.world.free()
  }
})

test('rozgrzana skrzynka wysycha przed przejściem do zapasu paliwa', () => {
  const sim = new Simulation(initial())
  sim.spawn(6)
  const o = sim.objects[0]!
  o.sample.add(sensible(o.sample.material, 800) * o.sample.kg)
  const out = new Float32Array(T.Count)
  sim.tick(0.016, out)
  assert.ok(o.strain > 0 && o.strain < 1)
  for (let i = 0; i < 32; i++) sim.tick(0.016, out)
  assert.equal(sim.objects[0], undefined)
  near(sim.fire.fuel, 6 + items[6].kg)
  sim.world.free()
})
