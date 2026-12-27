import { parts } from '../core/parts'
import R from '@dimforge/rapier3d-compat'
import { ambient, flux } from '../core/thermodynamics'

export function yieldStrength(k: number, critical: number, base = 1) {
  return base * Math.max(0, 1 - (Math.max(0, k - ambient) / (critical - ambient)) ** 2)
}
export class Structure {
  pieces
  mask = 0
  constructor(private world: R.World) {
    const base = world.createRigidBody(R.RigidBodyDesc.fixed())
    const rot = { x: 0, y: 0, z: 0, w: 1 }
    this.pieces = parts.map(([x, y, z, w, h, d, , critical], i) => {
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z))
      world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setMass(w * h * d * 300), body)
      const joint = world.createImpulseJoint(
        R.JointData.fixed({ x, y, z }, rot, { x: 0, y: 0, z: 0 }, rot),
        base,
        body,
        true,
      )
      return { body, joint, critical, k: ambient, strength: 1, bit: 1 << i }
    })
  }
  step(dt: number, power: number, k: number, pos: R.Vector, pressure: number) {
    for (const part of this.pieces) {
      if (this.mask & part.bit) continue
      const q = part.body.translation()
      const d2 = (q.x - pos.x) ** 2 + (q.y - pos.y) ** 2 + (q.z - pos.z) ** 2
      const target = ambient + Math.min(k - ambient, flux(power, d2) / 32)
      part.k += (target - part.k) * dt * 0.6
      part.strength = yieldStrength(part.k, part.critical)
      if (part.strength <= 0.08 + Math.max(0, pressure - 101300) / 120000) {
        this.mask |= part.bit
        this.world.removeImpulseJoint(part.joint, true)
        part.body.setAngvel({ x: 0.18, y: 0.12, z: -0.24 }, true)
      }
    }
  }
}
