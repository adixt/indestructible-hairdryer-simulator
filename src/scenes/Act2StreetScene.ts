import * as T from 'three/webgpu'
import { block, cylinder, bake } from './models'

export function street() {
  const group = new T.Group(),
    car = new T.Group(),
    tires = new T.Group(),
    decor = new T.Group()
  group.add(decor, car)
  car.position.set(7, 0, 0.5)
  const body = block(car, 0xc93c2b, 0, 0.66, 0, 1.82, 0.76, 3.98, 0.16)
  body.material.metalness = 0.68
  body.material.roughness = 0.28
  const windows = block(car, 0x273b4d, 0, 1.19, 0, 1.67, 0.76, 2.24, 0.24)
  windows.material.roughness = 0.09
  windows.material.metalness = 0.52
  block(car, 0xdc4b32, 0, 1.57, 0, 1.46, 0.1, 1.88)
  for (const x of [-0.86, 0.86])
    for (const z of [-1.22, 1.22]) {
      cylinder(tires, 0x181e29, x, 0.4, z, 0.39, 0.29).rotation.z = Math.PI / 2
      block(car, 0xffd77b, x * 0.76, 0.78, Math.sign(z) * 1.98, 0.38, 0.19, 0.05)
    }
  car.add(tires)
  cylinder(decor, 0xe04329, 4.5, 0.5, 1.7, 0.18, 1)
  cylinder(decor, 0xb62511, 4.5, 0.98, 1.7, 0.27, 0.15, 0.17)
  cylinder(decor, 0xf4472c, 4.5, 0.66, 1.7, 0.11, 0.64).rotation.z = Math.PI / 2
  for (let i = 0; i < 5; i++) {
    const h = 4 + i * 1.15
    block(decor, 0x456279, 13.3, h / 2, i * 4 - 8, 3, h, 3.8)
    for (let y = 1; y < h; y += 1.5)
      for (let z = -1; z <= 1; z++)
        block(decor, 0xffd496, 11.78, y, i * 4 - 8 + z, 0.05, 0.79, 0.64)
  }
  bake(decor)
  const path = new T.CatmullRomCurve3([
    new T.Vector3(4.22, 0.66, 1.7),
    new T.Vector3(3, 1.55, 1.3),
    new T.Vector3(1.7, 1.65, 0.7),
    new T.Vector3(0, 0.7, 0),
  ])
  const jet = new T.Mesh(
    new T.TubeGeometry(path, 24, 0.055, 8, false),
    new T.MeshPhysicalMaterial({
      color: 0x79cfff,
      transparent: true,
      opacity: 0.65,
      roughness: 0.16,
    }),
  )
  group.add(jet)
  return { group, car, body, tires, jet }
}
