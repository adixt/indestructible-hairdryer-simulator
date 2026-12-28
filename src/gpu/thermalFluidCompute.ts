import { strata } from '../core/geology'
import * as THREE from 'three/webgpu'
import {
  float,
  vec2,
  vec3,
  vec4,
  mix,
  positionLocal,
  screenUV,
  texture,
  uniform,
  uv,
} from 'three/tsl'
import { center, resolution as n, samples, span, state, steps } from '../core/state'
import { T, capacity, deposits, firstItem, stride } from '../workers/protocol'

function target(size: number) {
  return new THREE.RenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false })
}
export class ThermalField {
  private front = target(n)
  private back = target(n)
  private small = target(samples)
  private prev = texture(this.front.texture, screenUV)
  private display = texture(this.front.texture)
  private solve = new THREE.QuadMesh(new THREE.NodeMaterial())
  private reduce = new THREE.QuadMesh(new THREE.NodeMaterial())
  private dt = uniform(0)
  private source = uniform(new THREE.Vector3())
  private power = uniform(0)
  private walls = uniform(new THREE.Vector4())
  private cooling = uniform(0)
  private fire = uniform(0)
  private soot = uniform(0)
  private cut = uniform(0)
  private local = uniform(1)
  private freeze = uniform(0)
  private co2 = uniform(0)
  readonly pools = new THREE.DataTexture(new Uint8Array(144), 12, 12, THREE.RedFormat)
  private flir = uniform(0)
  private pulses = new Float32Array(n * n)
  private metal = new THREE.DataTexture(this.pulses, n, n, THREE.RedFormat, THREE.FloatType)
  private dirty = false
  private pending = false
  private age = 0
  private clear = true
  readonly grid = new Float32Array(samples ** 2 * 4)
  readonly albedo = texture(new THREE.Texture())
  readonly section: THREE.Mesh
  readonly floor: THREE.Mesh
  constructor(
    private renderer: THREE.WebGPURenderer,
    base: THREE.Texture,
    private update: (h: Float32Array) => void,
  ) {
    this.metal.needsUpdate = true
    // RGBA = excess temperature (K), transported smoke, depth (m), metal (kg).
    const p = screenUV.sub(0.5).mul(span).add(vec2(center, 0))
    const [door, window, side, back] = [this.walls.x, this.walls.y, this.walls.z, this.walls.w]
    const maskX = p.x
      .add(3)
      .abs()
      .lessThan(0.11)
      .and(p.y.abs().lessThan(3))
      .select(side.mul(p.y.sub(1.5).abs().lessThan(0.6).select(door, 1)), 0)
    const maskZ = p.y
      .add(3)
      .abs()
      .lessThan(0.11)
      .and(p.x.abs().lessThan(3))
      .select(back.mul(p.x.add(0.6).abs().lessThan(1.3).select(window, 1)), 0)
    const open = float(1).sub(maskX.max(maskZ))
    const delta = p.sub(this.source.xz)
    const r = delta.length().max(0.15)
    const q = this.power
      .div(
        r
          .mul(r)
          .add(this.source.y.mul(this.source.y).max(0.25))
          .mul(4 * Math.PI),
      )
      .min(5e6)
    const old = this.prev
    const lap = old
      .sample(screenUV.add(vec2(1 / n, 0)))
      .add(old.sample(screenUV.sub(vec2(1 / n, 0))))
      .add(old.sample(screenUV.add(vec2(0, 1 / n))))
      .add(old.sample(screenUV.sub(vec2(0, 1 / n))))
      .sub(old.mul(4))
    const burn = this.fire.mul(140).div(r.mul(r).add(1))
    const latent = old.r.greaterThan(1107).and(old.r.lessThan(1257)).select(4.5, 1)
    const occlusion = p.x
      .lessThan(-3)
      .select(side.mul(door), 0)
      .max(p.y.lessThan(-3).select(back.mul(window), 0))
    const heat = q
      .mul(0.0045)
      .mul(float(1).sub(occlusion.mul(0.85)))
      .add(lap.r.mul(2))
      .add(burn)
      .sub(old.r.mul(0.25))
      .sub(this.cooling)
    const temp = old.r
      .add(heat.mul(this.dt).div(latent))
      .sub(this.co2.mul(420))
      .clamp(0, 8700)
      .mul(open)
    // Semi-Lagrangian advection with inward convection and a tangential eddy.
    const flow = vec2(delta.y.negate(), delta.x)
      .mul(0.2)
      .sub(delta)
      .div(r)
      .mul(temp.add(1).log().mul(0.22))
    const smoke = old
      .sample(screenUV.sub(flow.mul(this.dt).div(span)))
      .g.add(lap.g.mul(this.dt))
      .add(this.soot.div(r.add(1)).mul(this.dt))
      .mul(float(1).sub(this.dt.mul(0.55)))
      .clamp(0, 1)
      .mul(open)
    // Layer boundaries and latent heat change the excavation rate.
    let rate = float(strata[4].rate).mul(1)
    for (let i = 3; i >= 0; i--) rate = old.b.lessThan(strata[i].base).select(strata[i].rate, rate)
    const depth = old.b
      .add(temp.sub(1157).mul(0.0006).clamp(0, 1.4).mul(this.dt).mul(rate))
      .min(5.5)
    const pool = old.a
      .add(
        lap.a
          .mul(this.dt)
          .mul(4)
          .mul(float(1).sub(this.freeze.min(1))),
      )
      .add(texture(this.metal, screenUV).r)
    ;(this.solve.material as THREE.NodeMaterial).fragmentNode = vec4(
      temp,
      smoke,
      depth,
      pool.max(0),
    )
    ;(this.reduce.material as THREE.NodeMaterial).fragmentNode = this.display.sample(screenUV)
    const mat = new THREE.MeshStandardNodeMaterial()
    const coord = vec2(uv().x, uv().y.oneMinus())
    const sample = this.display.sample(coord)
    const world = coord.sub(0.5).mul(span).add(vec2(center, 0))
    const room = world.x.abs().max(world.y.abs()).lessThanEqual(3.05)
    const keep = this.local.lessThan(0.5).or(room)
    mat.maskNode = keep.and(this.cut.lessThan(0.5).or(world.y.lessThan(0)))
    mat.positionNode = positionLocal.add(vec3(0, 0, sample.b.negate().add(sample.a.min(0.18))))
    const glow = sample.r.sub(400).div(1300).clamp()
    this.albedo.value = base
    const contact = world
      .sub(this.source.xz)
      .length()
      .mul(1.05)
      .clamp()
      .oneMinus()
      .mul(this.source.y.sub(0.5).abs().oneMinus().clamp())
    const baseColor = this.albedo
      .sample(coord)
      .rgb.mul(contact.mul(0.82).oneMinus())
      .mul(sample.r.mul(0.001).clamp(0, 0.78).oneMinus())
    const hot = mix(baseColor, vec3(3, glow.mul(0.75), 0.035), glow)
    const surface = mix(
      hot,
      mix(vec3(3, 0.8, 0.18), vec3(0.6, 0.75, 0.9), this.freeze.min(1)),
      sample.a.mul(10).clamp(),
    ).add(sample.g.mul(0.12))
    this.pools.magFilter = THREE.LinearFilter
    const wet = texture(this.pools, world.div(6).add(0.5)).r.mul(1.8).clamp().mul(room.select(1, 0))
    mat.roughnessNode = mix(float(0.58), float(0.15), wet.max(sample.a.mul(10).clamp()))
    mat.metalnessNode = sample.a.mul(8).clamp(0, 0.82)
    mat.emissiveNode = vec3(3, 0.52, 0.06).mul(
      glow.add(sample.a.mul(8).clamp().mul(this.freeze.oneMinus())),
    )
    mat.colorNode = mix(
      surface.mul(wet.mul(0.32).oneMinus()),
      vec3(sample.x.div(2600).add(0.002)),
      this.flir,
    )
    mat.side = THREE.DoubleSide
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span, n - 1, n - 1), mat)
    this.floor.rotation.x = -Math.PI / 2
    this.floor.position.x = center
    // Cross-section at z=0. Sample the same field that deforms the floor.
    const face = new THREE.MeshBasicNodeMaterial()
    const depthM = uv().y.oneMinus().mul(6)
    const cutSample = this.display.sample(
      vec2(uv().x.sub(0.5).mul(16).sub(center).div(span).add(0.5), 0.5),
    )
    face.maskNode = depthM.greaterThanEqual(cutSample.b)
    const rgb = (hex: number) => {
      const c = new THREE.Color(hex)
      return vec3(c.r, c.g, c.b)
    }
    let rock = rgb(strata[4].color).mul(1)
    for (let i = 3; i >= 0; i--)
      rock = depthM.lessThan(strata[i].base).select(rgb(strata[i].color), rock)
    const excess = cutSample.r.mul(depthM.sub(cutSample.b).max(0).mul(-2).exp())
    const bedding = depthM.add(uv().x.mul(25).sin().mul(0.035))
    const grain = bedding.mul(76).sin().mul(0.04).add(bedding.mul(17).sin().mul(0.07)).add(0.93)
    face.colorNode = mix(rock.mul(grain), vec3(3, 0.45, 0.04), excess.div(1800).clamp())
    this.section = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), face)
    this.section.position.y = -3
  }
  reset() {
    this.clear = true
    this.age = 0
    this.co2.value = 0
    this.freeze.value = 0
    this.grid.fill(0)
    this.pulses.fill(0)
    this.metal.needsUpdate = true
  }
  cool() {
    this.freeze.value = 1
    this.co2.value = 1
  }
  ingest(frame: Float32Array) {
    for (let i = 0; i < capacity; i++) {
      const mass = frame[deposits + i]
      if (!mass) continue
      const j = (firstItem + i) * stride
      const x = Math.floor(((frame[j] - center) / span + 0.5) * n),
        z = Math.floor((frame[j + 2] / span + 0.5) * n)
      if (x < 0 || x >= n || z < 0 || z >= n) continue
      this.pulses[z * n + x] += mass
      this.dirty = true
      this.freeze.value = 0
    }
  }
  step(dt: number, b: Float32Array, act: number) {
    const r = this.renderer
    if (this.clear) {
      r.setRenderTarget(this.front)
      r.setClearColor(0, 0)
      r.clear()
      this.clear = false
    }
    for (let i = 0; i < 144; i++) this.pools.image.data![i] = Math.min(255, b[T.Pool + i] * 18000)
    this.pools.needsUpdate = true
    this.flir.value = +state.flir
    this.dt.value = Math.min(0.05, dt)
    this.source.value.fromArray(b)
    this.power.value = steps[state.step].p
    this.cooling.value = +state.rain * 110 + +state.hydrant * 360 + +state.sprinkler * 220
    this.fire.value = b[T.FireW] / 2e6
    this.soot.value = b[T.SootRate] * 120
    this.local.value = +(act === 1)
    this.cut.value = +state.slice
    this.walls.value.set(+!state.door, +!b[T.Window], +!(b[T.Mask] & 112), +!(b[T.Mask] & 15))
    if (dt === 0 && !this.dirty && !this.co2.value) {
      r.setRenderTarget(null)
      return
    }
    this.prev.value = this.front.texture
    if (this.dirty) this.metal.needsUpdate = true
    r.setRenderTarget(this.back)
    this.solve.render(r)
    const tmp = this.front
    this.front = this.back
    this.back = tmp
    this.display.value = this.front.texture
    this.co2.value = 0
    if (this.dirty) {
      this.dirty = false
      this.pulses.fill(0)
      this.metal.needsUpdate = true
    }
    this.age += dt
    if (!this.pending && this.age >= 0.1) {
      this.age %= 0.1
      this.pending = true
      r.setRenderTarget(this.small)
      this.reduce.render(r)
      this.read(state.epoch)
    }
    r.setRenderTarget(null)
  }
  private async read(epoch: number) {
    try {
      const raw = await this.renderer.readRenderTargetPixelsAsync(
        this.small,
        0,
        0,
        samples,
        samples,
      )
      if (epoch !== state.epoch) return
      const h = new Float32Array(samples ** 2)
      const gl = 'isWebGLBackend' in this.renderer.backend
      for (let z = 0; z < samples; z++)
        for (let x = 0; x < samples; x++) {
          const i = (z * samples + x) * 4,
            j = ((gl ? samples - 1 - z : z) * samples + x) * 4
          for (let c = 0; c < 4; c++) this.grid[i + c] = THREE.DataUtils.fromHalfFloat(raw[j + c])
          h[x * samples + z] = -this.grid[i + 2]
        }
      this.update(h)
    } finally {
      this.pending = false
    }
  }
}
