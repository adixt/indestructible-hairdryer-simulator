import * as T from 'three/webgpu'
import { iron, section } from './instruments'
import { center, items, samples, span, state } from '../core/state'
import { parts, substance, glassIndex } from '../core/parts'
import { materials } from '../thermodynamics/materials'
import { side, type Frame } from '../fluids/field'
import { T as M, capacity, kinds, temperatures, surfaceK } from '../workers/protocol'
import type { World } from '../scenes/world'

// Only instrumented surfaces are rendered. Unlit materials bypass the optical pass.
export class Infrared {
  scene = new T.Scene()
  cube = new T.BoxGeometry()
  unit = this.mesh()
  objects = Array.from({ length: capacity }, () => this.mesh())
  walls = parts.map(() => this.mesh())
  ground = this.mesh()
  mesh() {
    const mesh = new T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>(
      this.cube,
      new T.MeshBasicMaterial({ toneMapped: false }),
    )
    this.scene.add(mesh)
    return mesh
  }
  constructor() {
    this.scene.background = new T.Color(0x02010a)
    this.ground.geometry = new T.PlaneGeometry(span, span, samples - 1, samples - 1).rotateX(
      -Math.PI / 2,
    )
    this.ground.geometry.setAttribute(
      'color',
      new T.BufferAttribute(new Float32Array(samples ** 2 * 3), 3),
    )
    this.ground.material.vertexColors = true
    this.ground.position.x = center
  }
  render(w: World, b: Float32Array) {
    const local = w.act <= 2
    this.unit.position.copy(w.box.g.position)
    this.unit.quaternion.copy(w.box.g.quaternion)
    this.unit.material.color.setHex(iron(b[M.Temp], materials.steel.emissivity))
    this.walls.forEach((m, i) => {
      const [x, y, z, dx, dy, dz, , , kind] = parts[i]
      m.visible =
        local &&
        !(b[M.Mask] & (1 << i)) &&
        kind !== 'roof' &&
        (i < 10 || i === glassIndex || w.act === 2)
      if (!m.visible) return
      m.position.set(x, y, z)
      m.scale.set(dx, dy, dz)
      m.material.color.setHex(iron(b[surfaceK + i], materials[substance(kind)].emissivity))
    })
    this.objects.forEach((m, i) => {
      const obj = w.objects[i]
      m.visible = local && obj.visible
      if (!m.visible) return
      m.position.copy(obj.position)
      m.quaternion.copy(obj.quaternion)
      m.scale.copy(obj.scale)
      m.geometry = obj.geometry
      m.material.color.setHex(
        iron(b[temperatures + i], materials[items[b[kinds + i] - 1].material].emissivity),
      )
    })
    this.ground.visible = local
    if (local) {
      const { position, color } = this.ground.geometry.attributes
      const grid = w.field.grid,
        tint = new T.Color()
      for (let i = 0; i < position.count; i++) {
        const mat =
          grid[i * 4 + 3] > 0.01
            ? materials.steel
            : Math.max(Math.abs(position.getX(i) + center), Math.abs(position.getZ(i))) < 3
              ? materials.wood
              : materials.concrete
        position.setY(i, -grid[i * 4 + 2])
        tint.setHex(iron(293.15 + grid[i * 4], mat.emissivity))
        color.setXYZ(i, tint.r, tint.g, tint.b)
      }
      position.needsUpdate = color.needsUpdate = true
    }
    w.renderer.setRenderTarget(null)
    // Three also applies tone mapping in its final canvas pass.
    const previous = w.renderer.toneMapping
    w.renderer.toneMapping = T.NoToneMapping
    try {
      w.renderer.render(this.scene, w.camera)
    } finally {
      w.renderer.toneMapping = previous
    }
  }
}

export class FlowPlane {
  private pixels = new Uint8Array(side * side * 4)
  private texture = new T.DataTexture(this.pixels, side, side)
  mesh = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: this.texture,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  constructor() {
    this.texture.magFilter = T.LinearFilter
    this.texture.colorSpace = T.SRGBColorSpace
  }
  update(frame: Frame | undefined, local: boolean) {
    this.mesh.visible = local && !!frame && (state.pressureMap || state.schlieren)
    if (!this.mesh.visible || !frame) return
    const { values, max, horizontal } = section(frame, state.plane, state.layer, state.schlieren)
    const fraction = (state.layer + 0.5) / side
    const m = this.mesh
    m.scale.set(6, horizontal ? 6 : 3.2, 1)
    if (horizontal) {
      m.rotation.set(-Math.PI / 2, 0, 0)
      m.position.set(0, frame.depth === 1 ? 1.4 : fraction * 3.2, 0)
    } else if (state.plane === 'xy') {
      m.rotation.set(0, 0, 0)
      m.position.set(0, 1.6, 6 * fraction - 3)
    } else {
      m.rotation.set(0, -Math.PI / 2, 0)
      m.position.set(6 * fraction - 3, 1.6, 0)
    }
    values.forEach((v, i) => {
      const a = v / (max || 1),
        offset = 4 * (horizontal ? (side - 1 - Math.floor(i / side)) * side + (i % side) : i)
      if (state.schlieren) {
        this.pixels[offset] =
          this.pixels[offset + 1] =
          this.pixels[offset + 2] =
            Math.round(128 + 127 * a)
      } else {
        this.pixels[offset] = 32 + 220 * Math.max(0, a)
        this.pixels[offset + 1] = 52 + 92 * Math.abs(a)
        this.pixels[offset + 2] = 78 + 176 * Math.max(0, -a)
      }
      this.pixels[offset + 3] = 255
    })
    this.texture.needsUpdate = true
  }
}
