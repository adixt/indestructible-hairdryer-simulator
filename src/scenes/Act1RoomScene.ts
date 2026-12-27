import * as T from 'three/webgpu'
import { block, shape, ball, cylinder, bake } from './models'

export function room() {
  const group = new T.Group(),
    decor = new T.Group(),
    wood = 0x995831,
    cream = 0xffe6be,
    teal = 0x226372
  group.add(decor)
  block(decor, 0x314251, 0, -0.17, 0, 6.25, 0.31, 6.25, 0.06)
  block(decor, wood, 0, -0.045, 0, 6.16, 0.08, 6.16)
  for (const y of [0.09, 3.13]) {
    block(decor, cream, 0, y, -2.89, 6, 0.145, 0.09)
    block(decor, cream, -2.89, y, 0, 0.09, 0.145, 6)
  }
  const door = new T.Group()
  block(door, wood, 0, 1.15, 0.59, 0.105, 2.3, 1.18)
  for (const y of [0.6, 1.68]) block(door, 0xb77949, 0.06, y, 0.59, 0.045, 0.92, 0.89)
  ball(door, 0xffcf73, 0.13, 1.12, 1.02, 0.065)
  door.position.set(-2.95, 0, 0.91)
  group.add(door)
  for (const z of [0.86, 2.14]) block(decor, cream, -2.87, 1.18, z, 0.12, 2.4, 0.1)
  block(decor, cream, -2.87, 2.35, 1.5, 0.12, 0.1, 1.35)
  const glass = block(group, 0x8cddff, -0.6, 1.85, -3, 2.6, 1.7, 0.05)
  glass.material.emissive.setHex(0x489ddf)
  for (const x of [-1.9, -0.6, 0.7]) block(decor, cream, x, 1.85, -2.88, 0.085, 1.8, 0.14)
  for (const y of [0.99, 2.12, 2.7]) block(decor, cream, -0.6, y, -2.88, 2.72, 0.085, 0.14)
  block(decor, cream, -0.6, 0.95, -2.8, 2.86, 0.1, 0.35)
  // Low cabinet, record sleeves and a houseplant
  block(decor, wood, 1.86, 0.52, -2.45, 1.6, 0.91, 0.7, 0.035)
  for (const x of [1.49, 2.24]) {
    block(decor, 0xd18d56, x, 0.5, -2.08, 0.7, 0.77, 0.04)
    ball(decor, 0x553321, x, 0.75, -2.03, 0.04)
  }
  for (let i = 0; i < 4; i++)
    block(decor, [cream, teal, 0xdc5533, cream][i], 1.46, 1.02 + i * 0.08, -2.47, 0.5, 0.075, 0.36)
  cylinder(decor, 0xd56b43, 2.28, 1.14, -2.41, 0.15, 0.34, 0.23)
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39
    ball(
      decor,
      i % 2 ? 0x519356 : 0x29664e,
      2.28 + 0.18 * Math.cos(a),
      1.48 + i * 0.036,
      -2.41 + 0.19 * Math.sin(a),
      0.09,
      0.29,
      0.12,
    ).rotation.z = Math.cos(a)
  }
  // Sofa and wall art
  block(decor, teal, -2.19, 0.33, -0.91, 1.18, 0.57, 2.7, 0.12)
  block(decor, teal, -2.65, 0.83, -0.91, 0.37, 1.04, 2.7, 0.14)
  for (const z of [-1.47, -0.37]) {
    block(decor, 0x4ea2a0, -2.05, 0.63, z, 0.91, 0.24, 1.05, 0.09)
    block(decor, 0x3e898c, -2.46, 1, z, 0.31, 0.78, 1.05, 0.12).rotation.z = 0.15
  }
  for (const z of [-2.2, 0.37]) block(decor, teal, -2.18, 0.63, z, 1.22, 0.7, 0.23, 0.09)
  block(decor, 0xffb54c, -2.16, 1.02, -0.26, 0.24, 0.55, 0.58, 0.09).rotation.x = 0.3
  block(decor, wood, -2.87, 2.18, -0.86, 0.1, 1.18, 1.58)
  block(decor, cream, -2.81, 2.18, -0.86, 0.04, 1.05, 1.45)
  ball(decor, 0xe5643e, -2.78, 2.28, -0.85, 0.02, 0.34, 0.34)
  for (let i = 0; i < 3; i++) block(decor, teal, -2.75, 1.84 + i * 0.065, -0.86, 0.025, 0.032, 1.24)
  // Floor light
  cylinder(decor, 0x243947, 2.1, 0.05, 1.42, 0.3, 0.08)
  cylinder(decor, 0x243947, 2.1, 0.86, 1.42, 0.032, 1.66)
  cylinder(decor, 0xffca72, 2.1, 1.83, 1.42, 0.38, 0.54, 0.24)
  const light = new T.PointLight(0xffb34a, 4.5, 3.7)
  light.position.set(2.1, 1.48, 1.42)
  group.add(light)
  // Cat on a woven mat
  block(decor, 0xa84533, -1.38, 0.018, 1.74, 1.62, 0.028, 1.18)
  for (const x of [-2.06, -0.7]) block(decor, cream, x, 0.035, 1.74, 0.06, 0.009, 1.14)
  const ginger = 0xe88a36
  ball(decor, ginger, -1.4, 0.235, 1.72, 0.26, 0.24, 0.4)
  ball(decor, ginger, -1.35, 0.49, 1.94, 0.26, 0.234, 0.23)
  for (const x of [-1.51, -1.19]) {
    shape(decor, new T.ConeGeometry(0.12, 0.25, 6), ginger, x, 0.696, 1.94)
    ball(decor, 0x162030, x * 0.67 - 0.445, 0.525, 2.146, 0.026, 0.046, 0.023)
    ball(decor, cream, x, 0.105, 2, 0.084)
  }
  ball(decor, cream, -1.35, 0.41, 2.15, 0.098, 0.067, 0.05)
  ball(decor, 0x48251e, -1.35, 0.443, 2.194, 0.036, 0.023, 0.02)
  ball(decor, ginger, -1.72, 0.136, 1.5, 0.25, 0.07, 0.076)
  cylinder(decor, 0xc0c9d8, 0, 3.11, -2.63, 0.13, 0.16, 0.09)
  bake(decor)
  const fire = block(group, 0xff6021, 0, 2.98, 0, 6, 0.18, 6)
  fire.material.transparent = true
  fire.material.emissive.setHex(0xff4400)
  return { group, door, glass, fire, decor }
}
