import { Infrared, FlowPlane } from '../science/views'
import { stresses } from '../workers/protocol'
import { surface } from '../core/geology'
import { sample, nozzle, type Frame } from '../fluids/field'
import { temperatures, fractions, deformation, widths, heights } from '../workers/protocol'
import { materials } from '../thermodynamics/materials'
import { emission } from '../core/incandescence'
import { finish, scorchedPlaster } from './finishes'
import * as T from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { normalWorld, positionWorld, cameraPosition, time, vec3 } from 'three/tsl'
import { room } from './Act1RoomScene'
import { street } from './Act2StreetScene'
import { continent } from './Act3ContinentScene'
import { orbit } from './Act4OrbitScene'
import { dryer, block, groundMap } from './models'
import { parts, cuts, fragmentCount, glassIndex } from '../core/parts'
import { items, state, steps } from '../core/state'
import { actOf, exposure } from '../core/scaleDirector'
import { regime, wind, photosphere } from '../core/thermodynamics'
import { density } from '../workers/rk4Ballistics'
import { capacity, firstItem, stride, strength, kinds, T as M, EventBit } from '../workers/protocol'
import { ThermalField } from '../gpu/thermalFluidCompute'
import { Particles } from '../gpu/particleSystem'
import { Optics } from '../gpu/postProcessing'

function pose(m: T.Object3D, b: Float32Array, i: number) {
  m.position.fromArray(b, i * stride)
  m.quaternion.fromArray(b, i * stride + 3)
}
export class World {
  flow?: Frame
  infrared = new Infrared()
  plane = new FlowPlane()
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(39, 1, 0.05, 1600)
  controls: OrbitControls
  room = room()
  street = street()
  continent = continent()
  orbit = orbit()
  box = dryer()
  field: ThermalField
  optics: Optics
  particles = new Particles()
  cracks = scorchedPlaster()
  sun = new T.DirectionalLight(0xffdb9c, 4.2)
  floorMap = groundMap()
  highMap?: T.CanvasTexture
  sky = new T.Color()
  structures = parts.map(([x, y, z, w, h, d, c, , kind]) => {
    const m = block(this.scene, c, x, y, z, w, h, d)
    if (kind === 'roof') {
      m.material.transparent = true
      m.material.opacity = 0.32
    }
    if (kind === 'lamp' || kind === 'sign')
      block(m, kind === 'lamp' ? 0xffdf83 : 0xef5034, 0, 0.5, 0, 8, 0.08, 2)
    return m
  })
  debris = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.72 }),
    fragmentCount,
  )
  private shard = new T.Object3D()
  private tint = new T.Color()
  section = new T.Mesh(
    new T.PlaneGeometry(1, 1, 32, 32),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
  sphere = new T.SphereGeometry(0.26, 16, 12)
  cube = new T.BoxGeometry(0.4, 0.4, 0.4)
  objects = Array.from(
    { length: capacity },
    () =>
      new T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>(this.cube, new T.MeshStandardMaterial()),
  )
  plasma = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.MeshBasicNodeMaterial())
  wave = new T.Mesh(
    new T.RingGeometry(0.94, 1, 64),
    new T.MeshBasicMaterial({ color: 0xffddaa, transparent: true, side: T.DoubleSide }),
  )
  arrows = Array.from(
    { length: 25 },
    (_, i) =>
      new T.ArrowHelper(
        new T.Vector3(0, 1, 0),
        new T.Vector3(((i % 5) - 2) * 0.68, 0.7, (Math.floor(i / 5) - 2) * 0.68),
        1,
        0x41ebed,
      ),
  )
  dir = new T.Vector3()
  goal = new T.Vector3()
  eye = new T.Vector3()
  act = 0
  transition = 0
  waveAge = 10
  shake = 0
  epoch = -1
  cut = false
  constructor(
    public renderer: T.WebGPURenderer,
    update: (h: Float32Array) => void,
  ) {
    this.controls = new OrbitControls(this.camera, renderer.domElement)
    this.controls.enableDamping = true
    this.controls.minDistance = 1.5
    this.controls.maxDistance = 630
    this.controls.addEventListener('start', () => (this.transition = 0))
    this.field = new ThermalField(renderer, this.floorMap, update)
    this.section.geometry.setAttribute(
      'color',
      new T.BufferAttribute(new Float32Array(33 * 33 * 3), 3),
    )
    this.scene.add(this.section, this.field.section)
    this.optics = new Optics(renderer, this.field.pools)
    const sun = this.sun
    sun.position.set(-3, 6, -9)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -5, right: 5, bottom: -5, top: 5, near: 0.1, far: 24 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.012
    sun.shadow.bias = -0.0002
    sun.shadow.radius = 2
    const plaster = finish(false)
    for (const m of this.structures.slice(0, 7)) {
      m.material.normalMap = plaster
      m.material.roughnessMap = plaster
      m.material.roughness = 1
    }
    const fill = new T.DirectionalLight(0xffebda, 1.12)
    fill.position.set(4, 6, 5)
    this.scene.add(fill)
    const hemi = new T.HemisphereLight(0xd7e9ff, 0xb38a76, 1.32)
    for (const root of [
      this.room.decor,
      this.room.door,
      this.box.g,
      ...this.structures,
      ...this.objects,
      this.street.group,
    ])
      root.traverse((m) => {
        if (m instanceof T.Mesh && m !== this.room.view) m.castShadow = m.receiveShadow = true
      })
    this.debris.count = 0
    this.debris.castShadow = this.debris.receiveShadow = true
    this.debris.frustumCulled = false
    this.scene.add(this.debris)
    this.field.floor.receiveShadow = true
    const grid = new T.GridHelper(36, 36, 0x192939, 0x152637)
    grid.position.y = -0.37
    this.room.group.add(grid)
    this.scene.background = this.sky
    this.scene.add(
      sun,
      hemi,
      this.room.group,
      this.street.group,
      this.continent.group,
      this.orbit.group,
      this.box.g,
      this.field.floor,
      this.plane.mesh,
      this.particles.mesh,
      this.plasma,
      this.wave,
      ...this.arrows,
      ...this.objects,
    )
    this.wave.rotation.x = -Math.PI / 2
    const edge = normalWorld.dot(cameraPosition.sub(positionWorld).normalize()).abs()
    const noise = positionWorld.y.mul(6).add(time.mul(4)).sin().mul(0.35)
    this.plasma.material.colorNode = vec3(6, edge.mul(3).add(noise).add(0.9), edge.mul(3).add(0.16))
  }
  resize(w: number, h: number, ratio: number) {
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.optics.resize(Math.floor(w * ratio), Math.floor(h * ratio))
    if (this.act) this.focus(this.act)
  }
  focus(act: number) {
    const zoom = Math.max(1, (act === 3 ? 2.12 : 1.25) / this.camera.aspect)
    if (state.slice) {
      this.eye.set(0, -1.3, 13)
      this.goal.set(0, -1.9, 0)
    } else if (act === 1) {
      this.eye.set(5.65, 5.85, 9.55)
      this.goal.set(0, 1.22, 0)
    } else if (act === 2) {
      this.eye.set(14, 11, 18)
      this.goal.set(3.2, 1.1, 0)
    } else if (act === 3) {
      this.eye.set(0, 85, 159)
      this.goal.set(0, 5, 0)
    } else {
      this.eye.set(19, 13, 31)
      this.goal.set(0, 2, 0)
    }
    this.eye.sub(this.goal).multiplyScalar(zoom).add(this.goal)
    if (!this.act) {
      this.camera.position.copy(this.eye)
      this.controls.target.copy(this.goal)
    }
    this.act = act
    this.cut = state.slice
    this.epoch = state.epoch
    this.transition = 0.88
  }
  receive(b: Float32Array) {
    const act = actOf(state)
    if (this.epoch !== state.epoch) {
      this.waveAge = 10
      this.shake = 0
    }
    if (this.act !== act || this.epoch !== state.epoch || this.cut !== state.slice) this.focus(act)
    pose(this.box.g, b, 0)
    const pos = this.box.g.position
    const local = act <= 2
    this.room.group.visible = local && !state.slice
    this.street.group.visible = act === 2 && !state.slice
    this.street.jet.visible = state.hydrant
    this.field.section.visible = state.slice && local
    this.section.visible = state.slice && local
    this.box.g.visible = !this.section.visible
    if (this.section.visible) {
      this.section.position.copy(pos)
      this.section.position.z = Math.max(0.02, pos.z)
      const { position, color } = this.section.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        const edge = 2 * Math.max(Math.abs(position.getX(i)), Math.abs(position.getY(i)))
        const temp = b[M.Core] + (b[M.Temp] - b[M.Core]) * edge ** 2
        const heat = Math.min(1, Math.log1p(Math.max(0, temp - 293)) / 9)
        color.setXYZ(i, heat * heat * 2, heat ** 4, 0.45 * (1 - heat))
      }
      color.needsUpdate = true
    }
    this.continent.group.visible = act === 3
    this.orbit.group.visible = act === 4
    this.field.floor.visible = local
    this.room.decor.visible = !(b[M.Mask] & 127) && b[M.Crater] < 0.25
    this.room.glass.visible = !b[M.Window]
    this.room.light.visible = this.room.decor.visible
    this.room.view.visible = act === 1 && !b[M.Window]
    this.room.door.rotation.y = state.door ? 1.52 : 0
    this.room.door.visible = !(b[M.Mask] & 112)
    this.room.fire.visible = !!b[M.Flash]
    this.room.fire.material.opacity = 0.46 + 0.14 * Math.sin(b[M.Time] * 12)
    this.street.tires.visible = b[M.Car] === 0
    this.street.car.rotation.z = b[M.Car] === 2 ? 0.55 : 0
    this.street.car.position.y = b[M.Car] === 2 ? 0.35 : b[M.Car] ? -0.18 : 0
    this.street.body.material.color.setHex(b[M.Car] === 2 ? 0x24252a : 0xc93c2b)
    let index = 0,
      visible = 0
    for (let i = 0; i < parts.length; i++) {
      const m = this.structures[i],
        kind = parts[i][8]
      const show = local && !state.slice && (i < 10 || act === 2 || i === glassIndex)
      const broken = !!(b[M.Mask] & (1 << i))
      if (broken) {
        for (const cell of cuts[i]) {
          const offset = M.Debris + stride * index++
          if (!show) continue
          this.shard.position.fromArray(b, offset)
          this.shard.quaternion.fromArray(b, offset + 3)
          this.shard.scale.fromArray(cell.size)
          this.shard.updateMatrix()
          this.debris.setMatrixAt(visible, this.shard.matrix)
          this.tint.setHex(state.stress ? 0xe94928 : parts[i][6])
          this.debris.setColorAt(visible++, this.tint.multiplyScalar(0.72 + 0.28 * cell.share))
        }
      }
      m.visible = show && !broken && kind !== 'roof' && i !== glassIndex
      if (!m.visible) continue
      pose(m, b, i + 1)
      if (i < 7) {
        const damage = !state.stress && b[strength + i] < 0.7 ? this.cracks : null
        if (m.material.map !== damage) {
          m.material.map = damage
          m.material.needsUpdate = true
        }
      }
      if (kind === 'lamp') m.rotation.z -= b[M.Lamp]
      if (state.stress)
        m.material.color.setHSL(
          0.6 * (1 - b[stresses + i] / Math.max(1, b[M.MaxStress])),
          0.9,
          0.55,
        )
      else m.material.color.setHex(parts[i][6])
    }
    this.debris.count = visible
    this.debris.visible = visible > 0
    this.debris.instanceMatrix.needsUpdate = true
    if (this.debris.instanceColor) this.debris.instanceColor.needsUpdate = true
    for (let i = 0; i < capacity; i++) {
      const m = this.objects[i],
        kind = b[kinds + i] - 1
      m.visible = local && kind >= 0
      if (m.visible) {
        pose(m, b, firstItem + i)
        m.scale.set(b[widths + i], b[heights + i], b[widths + i])
        m.material.color.setHex(items[kind].color)
        if (kind === 6 || kind === 8) m.material.color.multiplyScalar(1 - 0.65 * b[deformation + i])
        const metal = kind >= 2 && kind <= 5
        const mat = materials[items[kind].material]
        const [r, g, blue] = emission(b[temperatures + i], mat.emissivity)
        m.material.emissive.setRGB(r, g, blue)
        m.material.metalness = metal ? 0.65 : 0
        m.material.roughness = metal ? 0.48 - 0.34 * b[fractions + i] : 0.72
        m.geometry = kind ? this.cube : this.sphere
      }
    }
    const power = steps[state.step].p
    for (const [i, arrow] of this.arrows.entries()) {
      arrow.visible = local && state.vectors && (!!this.flow || power > 0)
      if (!arrow.visible) continue
      const u = ((i % 5) - 2) * 0.68,
        v = (Math.floor(i / 5) - 2) * 0.68
      const axis = this.flow?.depth === 16 ? state.plane : 'xz'
      const fraction = (state.layer + 0.5) / 16
      const cut = 6 * fraction - 3
      if (axis === 'xz') arrow.position.set(u, this.flow?.depth === 16 ? fraction * 3.2 : 1.4, v)
      else if (axis === 'xy') arrow.position.set(u, 1.6 + v, cut)
      else arrow.position.set(cut, 1.6 + v, u)
      const { x, y, z } = arrow.position
      const a = sample(this.flow, x, y, z)
      if (a) {
        this.dir.set(a.x, a.y, a.z)
        const speed = this.dir.length()
        arrow.visible = speed > 0.001
        if (arrow.visible) {
          arrow.setDirection(this.dir.normalize())
          arrow.setLength(Math.min(0.96, 0.16 + Math.sqrt(speed) * 0.48))
          arrow.setColor(new T.Color().setHSL(0.52 - 0.5 * Math.min(1, a.heat / 100), 0.9, 0.55))
        }
        continue
      }
      this.dir.copy(pos).sub(arrow.position)
      const r = this.dir.length()
      this.dir.y = r < 1 ? 3 : 0.8
      arrow.setDirection(this.dir.normalize())
      arrow.setLength(Math.min(2, 0.25 + wind(power, r) * 0.14))
    }
    if (act === 3) this.continent.update(pos, b[M.V], !!(b[M.Blast] & EventBit.Impact), b[M.Time])
    if (act === 4) this.orbit.update(pos, b, state.epoch)
    if (b[M.Blast] && (state.scenario !== 'thunder' || b[M.Blast] & EventBit.Shock)) {
      this.waveAge = 0
      this.wave.position.copy(pos)
      this.wave.position.y = act === 3 ? surface(pos.x, 0) + 0.25 : 0.12
    }
    this.field.ingest(b)
  }
  quality(level: number) {
    this.field.albedo.value = level === 2 ? (this.highMap ??= groundMap(4096)) : this.floorMap
    this.optics.level = level
    this.room.glass.material.transmission = level === 0 ? 0 : 0.94
    this.room.glass.material.opacity = level === 0 ? 0.12 : 1
  }
  draw(dt: number, b: Float32Array, count: number) {
    const pos = this.box.g.position,
      k = b[M.Temp],
      p = steps[state.step].p
    const light =
      Math.max(0.012, 2 ** (-Math.max(0, exposure(p) - 14) * 0.3)) *
      Math.max(0.01, 1 - b[M.H] / 75000)
    if (this.act === 1) this.sky.setRGB(0.009, 0.018, 0.032).multiplyScalar(light)
    else this.sky.setRGB(0.21, 0.5, 0.92).multiplyScalar(light)
    const [red, green, blue] = emission(k)
    const [r, g, bl] = emission(b[M.Core], 0.82)
    if (p > 0) this.box.rotor.rotation.z += dt * 16
    this.box.coil.material.emissive.setRGB(r, g, bl)
    this.box.shell.material.color.setHex(state.flir ? 0x080808 : 0xeb5416)
    this.box.shell.material.emissive.setRGB(red, green, blue)
    this.box.lamp.color.setRGB(red + 0.2 * r, green + 0.2 * g, blue + 0.2 * bl)
    this.box.lamp.intensity = 4
    this.sun.intensity = this.act === 1 ? 4.6 : 2
    this.renderer.toneMappingExposure = state.flir
      ? 1
      : 1.32 / (1 + 0.075 * Math.max(red, green, blue))
    const radius = photosphere(k, p, density(b[M.H]))
    this.plasma.visible = !state.slice && radius > 0.5 && b[M.H] < 100000
    this.plasma.position.copy(pos)
    this.plasma.scale.setScalar(Math.min(radius, this.act === 4 ? 1.8 : this.act === 3 ? 4 : 8))
    const axis = nozzle(b)
    const plume = sample(
      this.flow,
      pos.x + 0.55 * axis[0],
      pos.y + 0.55 * axis[1],
      pos.z + 0.55 * axis[2],
    )
    this.particles.drift.value.set(plume?.x ?? 0, plume?.y ?? 0, plume?.z ?? 0)
    this.optics.aerosol.value.set(230 * b[M.Lower], 160 * b[M.Upper], Math.min(5, 350 * b[M.Fog]))
    if (this.act > 2) this.optics.aerosol.value.setScalar(0)
    this.optics.origin.value.copy(pos)

    this.particles.update(
      pos,
      k,
      b[M.Time],
      count,
      !!(b[M.Blast] & EventBit.Steam),
      regime(k, b[M.Pressure]) === 4,
      b[M.FireW],
    )
    this.particles.mesh.visible &&= this.act <= 2
    const sonic = state.scenario === 'thunder'
    this.waveAge += dt
    const duration = sonic ? 5.83 : 1.6
    this.wave.visible = this.waveAge < duration
    this.wave.scale.setScalar((sonic ? 160 : 15) * (this.waveAge / duration) ** 0.4)
    this.wave.material.opacity = 0.7 * Math.max(0, 1 - this.waveAge / duration)
    if (this.act === 4 && b[M.Spatial] && b[M.H] >= 100000) {
      this.goal.set(0, -75, 0)
      this.eye
        .set(165, -40, 228)
        .sub(this.goal)
        .multiplyScalar(Math.max(1, 1.1 / this.camera.aspect))
        .add(this.goal)
    } else if (this.act === 4 && (pos.y > 2 || b[M.Spatial]) && pos.y < 150.6) {
      const d = pos.y
      this.goal.set(pos.x * 0.5, d * 0.45, pos.z * 0.5)
      this.eye.set(19 + d * 0.9, 13 + d * 0.68, 31 + d * 1.6)
      this.transition = 0.2
    }
    if (this.transition > 0) {
      this.transition -= dt
      const factor = 1 - Math.exp(-dt * 7)
      this.camera.position.lerp(this.eye, factor)
      this.controls.target.lerp(this.goal, factor)
    }
    this.controls.update()
    if (this.act <= 2) this.field.step(dt, b, this.act)
    const shake = Math.sin(b[M.Time] * 75) * this.shake
    this.shake = Math.max(0, this.shake - dt)
    this.camera.position.y += shake
    this.optics.room = this.act === 1 && this.room.decor.visible && !state.slice
    this.plane.update(this.flow, this.act <= 2)
    if (state.flir) this.infrared.render(this, b)
    else this.optics.render(this.scene, this.camera, pos)
    this.camera.position.y -= shake
  }
}
