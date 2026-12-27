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
  block(car, 0x273b4d, 0, 1.19, 0, 1.67, 0.76, 2.24, 0.24)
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
      for (let z = -1; z <= 1; z++) block(decor, 0xffd496, 11.78, y, i * 4 - 8 + z, 0.05, 0.79, 0.64)
  }
  bake(decor)
  const layers = new T.Group()
  const strata = [0, -0.22, -1.1, -3.8, -4.55, -6]
  for (let i = 0; i < 5; i++) {
    for (const dir of [-1, 1])
      block(
        layers,
        [0xb67447, 0x868c94, 0x73432a, 0x259cba, 0x413e43][i],
        dir * 4.55,
        (strata[i] + strata[i + 1]) / 2,
        -3,
        7.1,
        strata[i] - strata[i + 1],
        6,
      )
  }
  bake(layers)
  return { group, car, body, tires, layers }
}
