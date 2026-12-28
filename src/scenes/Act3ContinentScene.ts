import * as T from 'three/webgpu'
import { shape } from './models'
import { terrain } from './terrain'
import { surface } from '../core/geology'

export function continent() {
  const group = new T.Group()
  const { lod, clouds } = terrain()
  group.add(lod, clouds)
  const geo = new T.BufferGeometry()
  for (const key of ['position', 'color'])
    geo.setAttribute(key, new T.BufferAttribute(new Float32Array(360 * 3), 3))
  const line = new T.Line(geo, new T.LineBasicMaterial({ vertexColors: true }))
  line.frustumCulled = false
  group.add(line)
  const cloud = new T.Mesh(
    new T.ConeGeometry(3, 8, 24, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      side: T.DoubleSide,
    }),
  )
  cloud.rotation.z = -Math.PI / 2
  group.add(cloud)
  const craters = Array.from({ length: 12 }, () => {
    const c = shape(group, new T.CircleGeometry(3, 18), 0x442d27, 0, 0.1, 0)
    c.rotation.x = -Math.PI / 2
    c.visible = false
    return c
  })
  let previous = 100,
    count = 0,
    index = 0
  function update(pos: T.Vector3, v: number, impact: boolean, time: number) {
    clouds.position.x = 5 * Math.sin(time * 0.25)
    if (pos.x < previous) {
      count = index = 0
      for (const c of craters) c.visible = false
    }
    previous = pos.x
    if (impact) {
      const c = craters[index++ % craters.length]
      c.position.set(pos.x, surface(pos.x, 0) + 0.16, 0)
      c.visible = true
    }
    const mach = v / 343
    cloud.visible = mach > 1
    cloud.position.copy(pos)
    cloud.position.x -= 3
    cloud.scale.set(
      Math.min(2, 2.67 / Math.sqrt(Math.max(0.01, mach * mach - 1))),
      1,
      Math.min(2, 2.67 / Math.sqrt(Math.max(0.01, mach * mach - 1))),
    )
    if (count >= 360) {
      for (const k in geo.attributes) geo.attributes[k].array.copyWithin(0, 3)
      count--
    }
    geo.attributes.position.setXYZ(count, pos.x, pos.y, pos.z)
    geo.attributes.color.setXYZ(count, Math.min(1, mach / 7), 0.7, Math.max(0, 1 - mach / 8))
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true
    geo.setDrawRange(0, ++count)
  }
  return { group, update }
}
