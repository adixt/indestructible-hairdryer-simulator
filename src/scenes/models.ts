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
  cylinder(trim, dark, 0, 0, 0.49, 0.332, 0.07).rotation.x = Math.PI / 2
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    ball(trim, 0x778490, 0.15 * Math.cos(a), 0.15 * Math.sin(a), 0.529, 0.139, 0.058, 0.014).rotation.z =
      a + 0.5
  }
  for (let i = 1; i <= 5; i++)
    shape(trim, new T.TorusGeometry(0.062 * i, 0.009, 5, 32), dark, 0, 0, 0.548)
  cylinder(trim, 0xff8126, 0, 0, 0.55, 0.084, 0.03).rotation.x = Math.PI / 2
  for (let i = 0; i < 7; i++) block(trim, dark, 0.493, 0.26 - i * 0.08, 0, 0.02, 0.034, 0.54)
  block(trim, dark, 0, 0.575, 0, 0.49, 0.07, 0.115, 0.025)
  for (const x of [-0.21, 0.21]) block(trim, dark, x, 0.53, 0, 0.07, 0.11, 0.11)
  bake(trim)
  g.add(trim)
  const lamp = new T.PointLight(0xff7621, 3, 4)
  lamp.position.set(0.66, 0.34, 0.6)
  g.add(lamp)
  return { g, shell, lamp }
}
export function groundMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const ctx = c.getContext('2d')!
  ctx.scale(2048 / 24, 2048 / 24)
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
  const wood = ['#cd9062', '#dba16c', '#dca676', '#d8a16a', '#db995d']
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 4; j++) {
      const z = -3 + i * 0.3,
        x = -3 + j * 1.5
      rect(wood[(i * 3 + j * 2 + i * j) % 5], x, z, 1.49, 0.288)
      for (let k = 0; k < 6; k++)
        rect('#80501b22', x + 0.08 * k, z + 0.036 * k + 0.03, 0.45 + 0.07 * k, 0.012)
    }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 0.7
    rect('rgba(42,25,24,' + 0.03 * (1 - i / 60) + ')', -3, -3, 6, a)
    rect('rgba(42,25,24,' + 0.03 * (1 - i / 60) + ')', -3, -3, a, 6)
  }
  for (const [x, z, r] of [
    [0, 0, 1.06],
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
