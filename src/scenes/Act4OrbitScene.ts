import * as T from 'three/webgpu'
import { normalWorld, positionWorld, cameraPosition, vec3 } from 'three/tsl'
import { shape, bake } from './models'

export function orbit() {
  const group = new T.Group(),
    lake = new T.Group()
  const earth = new T.SphereGeometry(75, 128, 80)
  const colors = new Float32Array(earth.attributes.position.count * 3)
  const c = new T.Color()
  for (let i = 0; i < colors.length / 3; i++) {
    const a = earth.attributes.position,
      x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    const land =
      Math.sin(x * 0.09) +
      Math.cos(z * 0.13 + y * 0.05) +
      Math.cos(y * 0.14 + x * 0.08) +
      0.4 * Math.cos(x * 0.5 + z * 0.3)
    c.setHex(Math.abs(y) > 66 ? 0xeeeef6 : land > 0.55 ? 0x658655 : 0x165ca1)
    c.lerp(
      new T.Color(0xd3f4fd),
      Math.max(0, 0.52 * Math.sin(x * 0.42 + Math.sin(y * 0.2) * 2 + z * 0.34)),
    )
    c.toArray(colors, 3 * i)
  }
  earth.setAttribute('color', new T.BufferAttribute(colors, 3))
  const globe = new T.Mesh(earth, new T.MeshStandardMaterial({ vertexColors: true }))
  globe.position.y = -75
  const ray = new T.MeshBasicNodeMaterial()
  ray.transparent = true
  ray.depthWrite = false
  const rim = normalWorld.dot(cameraPosition.sub(positionWorld).normalize()).abs().oneMinus().pow(4)
  ray.colorNode = vec3(0.11, 0.54, 2)
  ray.opacityNode = rim
  globe.add(new T.Mesh(new T.SphereGeometry(76, 80, 40), ray))
  group.add(globe)
  shape(lake, new T.CylinderGeometry(23, 23, 0.4, 56), 0x147da0, 0, -0.2, 0)
  for (let i = 0; i < 38; i++)
    shape(
      lake,
      new T.IcosahedronGeometry(3 + 2 * Math.cos(i * 13)),
      0xb8e0e6,
      21 * Math.cos(i),
      0,
      21 * Math.sin(i),
    )
  bake(lake)
  group.add(lake)
  const jet = new T.Mesh(
    new T.ConeGeometry(1.8, 1, 24),
    new T.MeshBasicMaterial({ color: 0xb6edff, transparent: true, opacity: 0.64 }),
  )
  group.add(jet)
  const stars = new Float32Array(4500)
  for (let i = 0; i < stars.length; i++) stars[i] = (Math.random() - 0.5) * 1400
  const sky = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(stars, 3)),
    new T.PointsMaterial({ size: 1.35, color: 0xffffff }),
  )
  group.add(sky)
  function update(y: number, h: number) {
    jet.scale.y = y
    jet.position.y = y / 2
    jet.visible = h > 0 && h < 70000
    globe.visible = h > 25000
    lake.visible = h <= 25000
    sky.visible = h > 10000
    globe.rotation.y = h * 0.0000001
  }
  return { group, update }
}
