import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const cube = new T.BoxGeometry()
export function shape(
  parent: T.Object3D,
  geom: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new T.Mesh(geom, new T.MeshStandardMaterial({ color: c, roughness: 0.72 }))
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
export function block(
  parent: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  const m = shape(parent, r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube, c, x, y, z)
  if (!r) m.scale.set(w, h, d)
  return m
}
export function ball(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const m = shape(p, new T.SphereGeometry(1, 12, 10), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function cylinder(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  top = r,
) {
  return shape(p, new T.CylinderGeometry(top, r, h, 18), c, x, y, z)
}
// Bake static furniture into one draw call per group.
export function bake(group: T.Group) {
  const geos: T.BufferGeometry[] = []
  for (const m of group.children) {
    if (!(m instanceof T.Mesh)) continue
    m.updateMatrix()
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    g.applyMatrix4(m.matrix)
    const count = g.attributes.position.count,
      colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) m.material.color.toArray(colors, 3 * i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    geos.push(g)
  }
  group.clear()
  group.add(new T.Mesh(mergeGeometries(geos), new T.MeshStandardMaterial({ vertexColors: true })))
}
export function dryer() {
  const g = new T.Group(),
    dark = 0x202c38
  const shell = block(g, 0xff6922, 0, 0, 0, 0.98, 0.98, 0.98, 0.07)
  const trim = new T.Group()
  for (const x of [-0.402, 0.402]) {
    block(trim, dark, x, 0, 0, 0.08, 1.012, 1.01, 0.028)
    for (const y of [-0.38, 0.38]) ball(trim, 0xbecac8, x, y, 0.51, 0.025)
  }
  shell.material.roughness = 0.29
  shell.material.metalness = 0.22
  const rotor = new T.Group()
  g.add(rotor)
  cylinder(trim, dark, 0, 0, 0.49, 0.354, 0.07).rotation.x = Math.PI / 2
  for (let i = 0; i < 9; i++) {
    const a = (2 * Math.PI * i) / 9
    ball(
      rotor,
      0x93a7b3,
      0.166 * Math.cos(a),
      0.166 * Math.sin(a),
      0.538,
      0.135,
      0.048,
      0.009,
    ).rotation.z = a + 0.61
  }
  bake(rotor)
  const points = Array.from({ length: 641 }, (_, i) => {
    const a = (i / 640) * Math.PI * 2,
      r = 0.289 + 0.017 * Math.cos(48 * a)
    return new T.Vector3(r * Math.cos(a), r * Math.sin(a), 0.555 + 0.009 * Math.sin(48 * a))
  })
  const coil = shape(
    g,
    new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 640, 0.006, 5, true),
    0xb26636,
    0,
    0,
    0,
  )
  coil.material.metalness = 0.6
  for (let i = 1; i <= 6; i++)
    shape(trim, new T.TorusGeometry(0.056 * i, 0.006, 5, 64), 0x111c26, 0, 0, 0.575)
  for (let i = 0; i < 4; i++)
    block(trim, dark, 0, 0, 0.581, 0.678, 0.011, 0.014).rotation.z = (i * Math.PI) / 4
  cylinder(trim, 0xe06b27, 0, 0, 0.58, 0.079, 0.03).rotation.x = Math.PI / 2
  const rim = shape(g, new T.TorusGeometry(0.349, 0.019, 10, 64), 0xc9d2d7, 0, 0, 0.55)
  rim.material.metalness = 0.78
  rim.material.roughness = 0.24
  for (const x of [-0.23, 0.23]) {
    const wire = new T.CatmullRomCurve3([
      new T.Vector3(x, 0.41, 0.49),
      new T.Vector3(x * 0.88, 0.45, 0.52),
      new T.Vector3(x * 0.6, 0.41, 0.507),
      new T.Vector3(x * 0.39, 0.34, 0.496),
    ])
    shape(trim, new T.TubeGeometry(wire, 18, 0.012, 6, false), dark, 0, 0, 0)
  }
  block(trim, dark, 0.498, -0.323, 0, 0.021, 0.12, 0.43, 0.01)
  for (let i = 0; i < 5; i++)
    block(trim, 0xe8c684, 0.51, -0.323, 0.13 - i * 0.065, 0.01, 0.068, 0.025).rotation.x = 0.32
  for (let i = 0; i < 7; i++) block(trim, dark, 0.493, 0.26 - i * 0.08, 0, 0.02, 0.034, 0.54)
  block(trim, dark, 0, 0.575, 0, 0.49, 0.07, 0.115, 0.025)
  for (const x of [-0.21, 0.21]) block(trim, dark, x, 0.53, 0, 0.07, 0.11, 0.11)
  bake(trim)
  g.add(trim)
  const lamp = new T.PointLight(0xff7621, 3, 4)
  lamp.position.set(0.66, 0.34, 0.6)
  g.add(lamp)
  return { g, shell, lamp, rotor, coil }
}
export function groundMap(size = 2048) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  ctx.scale(size / 24, size / 24)
  ctx.translate(8, 12)
  const rect = (color: string, x: number, z: number, w: number, d: number) => {
    ctx.fillStyle = color
    ctx.fillRect(x, z, w, d)
  }
  rect('#526857', -8, -12, 24, 24)
  rect('#384350', 5, -12, 5, 24)
  for (let i = -12; i < 12; i += 2) rect('#eadcb5', 7.45, i, 0.1, 1)
  for (const x of [4, 10]) for (let i = -12; i < 12; i++) rect('#a5a299', x, i, 0.99, 0.99)
  rect('#755036', -3.1, -3.1, 6.2, 6.2)
  let seed = 45
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  ctx.save()
  ctx.beginPath()
  ctx.rect(-3, -3, 6, 6)
  ctx.clip()
  for (let i = 0; i < 28; i++)
    for (let j = -1; j < 5; j++) {
      const x = -3 + j * 1.35 + (i % 3) * 0.45,
        z = -3 + i * 0.22
      rect('hsl(' + (25 + rand() * 6) + ' 43% ' + (46 + rand() * 14) + '%)', x, z, 1.344, 0.214)
      for (let k = 0; k < 32; k++) {
        ctx.strokeStyle = rand() < 0.5 ? '#512c1c26' : '#ffeba825'
        ctx.lineWidth = 0.004
        ctx.beginPath()
        const y = z + 0.21 * rand()
        ctx.moveTo(x, y)
        ctx.bezierCurveTo(x + 0.34, y + 0.04 * rand(), x + 0.79, y - 0.04 * rand(), x + 1.34, y)
        ctx.stroke()
      }
    }
  ctx.restore()
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 0.7
    rect('rgba(42,25,24,' + 0.03 * (1 - i / 60) + ')', -3, -3, 6, a)
    rect('rgba(42,25,24,' + 0.03 * (1 - i / 60) + ')', -3, -3, a, 6)
  }
  for (const [x, z, r] of [
    [-2.2, -1, 0.98],
    [-2.2, 0, 1],
    [1.9, -2.36, 1.3],
    [2, 1.4, 0.65],
    [-1.42, 1.69, 0.55],
  ]) {
    const shade = ctx.createRadialGradient(x, z, 0, x, z, r)
    shade.addColorStop(0, '#1c1022ca')
    shade.addColorStop(1, '#29161900')
    ctx.fillStyle = shade
    ctx.fillRect(x - r, z - r, r * 2, r * 2)
  }
  const map = new T.CanvasTexture(c)
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
