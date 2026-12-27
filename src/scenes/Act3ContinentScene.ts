import * as T from 'three/webgpu'
import { block, shape, bake } from './models'

export function continent() {
  const group = new T.Group(),
    land = new T.Group()
  for (let i = 0; i < 3; i++) {
    block(land, [0xa1d6e8, 0x537440, 0x65554d][i], (i - 1) * 60, -3, 0, 60, 6, 56)
    for (let j = 0; j < 68; j++) {
      const h = 1 + Math.sin(j * 24) ** 2 * 4
      const x = (i - 1) * 60 + 28 * Math.cos(j * 2.4),
        z = 5 + 20 * Math.sin(j * 11) ** 2
      if (i === 1)
        shape(land, new T.ConeGeometry(1.7, h + 2, 6), 0x204934, x, h / 2, z * (j % 3 ? -1 : 1))
      else shape(land, new T.IcosahedronGeometry(h), i ? 0x857a76 : 0xe6faff, x, 0, -z)
    }
  }
  bake(land)
  group.add(land)
  const geo = new T.BufferGeometry()
  for (const key of ['position', 'color'])
    geo.setAttribute(key, new T.BufferAttribute(new Float32Array(360 * 3), 3))
  const line = new T.Line(geo, new T.LineBasicMaterial({ vertexColors: true }))
  line.frustumCulled = false
  group.add(line)
  const cloud = new T.Mesh(
    new T.ConeGeometry(3, 8, 24, 1, true),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: T.DoubleSide }),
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
  function update(pos: T.Vector3, v: number, impact: boolean) {
    if (pos.x < previous) {
      count = index = 0
      for (const c of craters) c.visible = false
    }
    previous = pos.x
    if (impact) {
      const c = craters[index++ % craters.length]
      c.position.x = pos.x
      c.visible = true
    }
    const mach = v / 343
    cloud.visible = mach > 1
    cloud.position.copy(pos)
    cloud.position.x -= 3
    cloud.scale.setScalar(Math.min(1.4, mach * 0.16))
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
