import { parts, cuts, glassIndex, substance } from '../core/parts'
import R from '@dimforge/rapier3d-compat'
import { ambient, flux } from '../core/thermodynamics'
import { materials } from '../thermodynamics/materials'

export function yieldStrength(k: number, critical: number, base = 1) {
  return base * Math.max(0, 1 - (Math.max(0, k - ambient) / (critical - ambient)) ** 2)
}

// Rotate a local offset without importing the graphics engine into the worker.
function rotate(q: R.Rotation, [x, y, z]: number[]) {
  const u = 2 * (q.y * z - q.z * y),
    v = 2 * (q.z * x - q.x * z),
    w = 2 * (q.x * y - q.y * x)
  return {
    x: x + q.w * u + q.y * w - q.z * v,
    y: y + q.w * v + q.z * u - q.x * w,
    z: z + q.w * w + q.x * v - q.y * u,
  }
}
export function fracture(world: R.World, body: R.RigidBody, index: number, spread: number) {
  const center = body.translation(),
    q = body.rotation(),
    omega = body.angvel(),
    mass = body.mass()
  const debris = cuts[index].map(({ size: [w, h, d], offset, share }) => {
    const r = rotate(q, offset)
    const p = { x: center.x + r.x, y: center.y + r.y, z: center.z + r.z }
    // Inherit v + omega cross r. The radial separation sums to zero
    // because the volume-weighted centroid of the partition is the origin.
    const v = body.velocityAtPoint(p)
    const child = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(p.x, p.y, p.z)
        .setRotation(q)
        .setAngvel(omega)
        .setLinvel(v.x + r.x * spread, v.y + r.y * spread, v.z + r.z * spread)
        .setCcdEnabled(index === glassIndex),
    )
    world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setMass(mass * share), child)
    return child
  })
  world.removeRigidBody(body)
  return debris
}

const modulus = { concrete: 30e9, steel: 200e9, wood: 10e9, glass: 70e9 }
export class Structure {
  pieces
  mask = 0
  constructor(private world: R.World) {
    const base = world.createRigidBody(R.RigidBodyDesc.fixed())
    const rot = { x: 0, y: 0, z: 0, w: 1 }
    this.pieces = parts.map(([x, y, z, w, h, d, , critical, kind], i) => {
      const material = substance(kind)
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z))
      world.createCollider(
        R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setMass(w * h * d * materials[material].density),
        body,
      )
      const joint = world.createImpulseJoint(
        R.JointData.fixed({ x, y, z }, rot, { x: 0, y: 0, z: 0 }, rot),
        base,
        body,
        true,
      )
      return {
        body,
        joint,
        critical,
        material: material as keyof typeof modulus,
        k: ambient,
        core: ambient,
        stress: 0,
        damage: 0,
        strength: 1,
        bit: 1 << i,
        fragments: [] as R.RigidBody[],
      }
    })
  }
  step(dt: number, power: number, k: number, pos: R.Vector, pressure: number) {
    for (const [i, part] of this.pieces.entries()) {
      if (this.mask & part.bit) continue
      const q = part.body.translation()
      const d2 = (q.x - pos.x) ** 2 + (q.y - pos.y) ** 2 + (q.z - pos.z) ** 2
      const target = ambient + Math.min(k - ambient, flux(power, d2) / 32)
      part.k += (target - part.k) * (1 - Math.exp(-dt * (i === glassIndex ? 2 : 0.6)))
      part.core += (part.k - part.core) * (1 - Math.exp(-dt * 0.28))
      const m = materials[part.material]
      const brittle = part.material === 'glass' || part.material === 'concrete'
      // Effective restraint of the hot skin by the colder interior.
      part.stress =
        modulus[part.material] *
        m.expansion *
        Math.abs(part.k - part.core) *
        (part.material === 'concrete' ? 0.18 : 0.55)
      const load =
        part.stress / m.strength +
        Math.max(0, pressure - 101300) / (i === glassIndex ? 40000 : 120000)
      part.damage = Math.min(1, part.damage + dt * 0.32 * Math.max(0, load - 0.25))
      part.strength = yieldStrength(part.k, part.critical, 1 - part.damage)
      if (part.strength <= 0.08 + load || (i === glassIndex && this.mask & 15)) {
        this.mask |= part.bit
        part.strength = 0
        this.world.removeImpulseJoint(part.joint, true)
        part.fragments = fracture(
          this.world,
          part.body,
          i,
          brittle ? Math.min(1.6, 0.24 + 0.4 * load) : 0.12,
        )
      }
    }
  }
}
