import * as THREE from 'three/webgpu'
import {
  getViewPosition,
  getScreenPosition,
  float,
  vec2,
  vec3,
  vec4,
  dot,
  mix,
  screenUV,
  texture,
  uniform,
} from 'three/tsl'
import { state } from '../core/state'

export class Optics {
  private target = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType })
  level = 1
  room = false
  private plain: THREE.NodeMaterial
  private enhanced: THREE.NodeMaterial
  private up = uniform(new THREE.Vector3())
  private eye = uniform(new THREE.Vector3())
  private inv = uniform(new THREE.Matrix4())
  private proj = uniform(new THREE.Matrix4())
  private world = uniform(new THREE.Matrix4())
  private pixel = uniform(new THREE.Vector2())
  private focus = uniform(0)
  private lens = uniform(0)
  private gloss = uniform(0)
  private shafts = uniform(0)
  private quad: THREE.QuadMesh
  private flir = uniform(0)
  private haze = uniform(0)
  private center = uniform(new THREE.Vector2())
  private t = uniform(0)
  private pos = new THREE.Vector3()
  constructor(private renderer: THREE.WebGPURenderer) {
    const mat = new THREE.NodeMaterial()
    const uv = screenUV
    const p = uv.sub(this.center)
    const heat = p.x.mul(12).add(this.t).sin().mul(0.018).add(p.x)
    const envelope = heat
      .mul(heat)
      .mul(-145)
      .sub(p.y.add(0.17).mul(p.y.add(0.17)).mul(22))
      .exp()
    // Gladstone–Dale: n - 1 = K rho. Deflect the ray along the density gradient.
    const rho = float(1.225).sub(envelope.mul(this.haze))
    const gradient = vec2(rho.dFdx(), rho.dFdy()).mul(0.000226)
    const rgb = texture(this.target.texture, uv.add(gradient.mul(1550))).rgb
    const l = dot(rgb, vec3(0.2126, 0.7152, 0.0722))
      .mul(1.8)
      .add(0.001)
      .pow(0.52)
      .clamp()
    const iron = mix(
      mix(vec3(0.005, 0.001, 0.04), vec3(0.42, 0.015, 0.6), l.mul(3).clamp()),
      vec3(2, 0.22, 0.025),
      l.sub(0.3).mul(3).clamp(),
    )
    const color = mix(iron, vec3(3, 3, 1.6), l.sub(0.63).mul(2.7).clamp())
    mat.fragmentNode = vec4(mix(rgb, color, this.flir), 1)
    this.plain = mat
    this.target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)
    const depth = texture(this.target.depthTexture)
    const scene = texture(this.target.texture)
    const view = getViewPosition(uv, depth.sample(uv).r, this.inv)
    const worldPos = this.world.mul(vec4(view, 1)).xyz
    const dist = view.z.negate()
    const coc = dist.sub(this.focus).abs().div(dist.max(0.1)).mul(9).clamp(0, 5).mul(this.lens)
    let blur = rgb.mul(2),
      bloom = vec3(0).mul(1),
      ao = float(0).mul(1)
    // Depth-limited contact occlusion and a six-tap aperture in linear HDR.
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3
      const dir = this.pixel.mul(vec2(Math.cos(angle), Math.sin(angle)))
      const tap = uv.add(dir.mul(5))
      const q = getViewPosition(tap, depth.sample(tap).r, this.inv)
      const delta = q.z.sub(view.z)
      ao = ao.add(delta.sub(0.035).mul(8).clamp().mul(delta.abs().mul(1.7).oneMinus().clamp()))
      blur = blur.add(scene.sample(uv.add(dir.mul(coc))).rgb)
      const bright = scene.sample(uv.add(dir.mul(i % 2 ? 4 : 9))).rgb
      bloom = bloom.add(bright.sub(1.25).max(0).min(6))
    }
    const base = mix(rgb, blur.div(8), coc.clamp()).mul(ao.mul(0.105).oneMinus())
    // Mirror rays for wet, horizontal surfaces. Reject off-screen and deep hits.
    const up = this.up
    const ray = view.normalize().reflect(up)
    let reflected = vec3(0).mul(1),
      free = float(1).mul(1)
    for (let i = 1; i <= 8; i++) {
      const point = view.add(ray.mul(0.07 * i * i))
      const sampleUV = getScreenPosition(point, this.proj)
      const hit = getViewPosition(sampleUV, depth.sample(sampleUV).r, this.inv)
      const gap = hit.z.sub(point.z)
      const inside = sampleUV.x.sub(0.5).abs().max(sampleUV.y.sub(0.5).abs())
      const weight = gap
        .greaterThan(0)
        .and(gap.lessThan(0.12 * i))
        .and(inside.lessThan(0.49))
        .select(free, 0)
      reflected = reflected.add(scene.sample(sampleUV).rgb.mul(weight))
      free = free.sub(weight)
    }
    const wet = worldPos.y.abs().lessThan(0.012).select(this.gloss, 0)
    // Integrate a window aperture along the visible segment of the camera ray.
    const eye = this.eye
    const direction = worldPos.sub(eye).normalize()
    const length = worldPos.sub(eye).length()
    let beam = float(0).mul(1)
    for (let i = 0; i < 12; i++) {
      const point = worldPos.sub(direction.mul(length.min(6).mul((i + 0.5) / 12)))
      const z = point.z.add(3)
      const x = point.x
        .add(0.6)
        .sub(z.mul(1 / 3))
        .abs()
      const y = point.y.add(z.mul(2 / 3))
      const aperture = x
        .lessThan(1.27)
        .and(x.greaterThan(0.045))
        .and(y.greaterThan(1))
        .and(y.lessThan(2.7))
        .and(y.sub(2.12).abs().greaterThan(0.05))
      beam = beam.add(aperture.and(z.greaterThan(0)).and(point.y.greaterThan(0)).select(0.009, 0))
    }
    this.enhanced = new THREE.NodeMaterial()
    const film = mix(base, reflected, free.oneMinus().mul(wet))
      .add(bloom.mul(0.027))
      .add(vec3(1, 0.67, 0.29).mul(beam).mul(this.shafts))
    this.enhanced.fragmentNode = vec4(film, 1)
    this.quad = new THREE.QuadMesh(mat)
  }
  resize(w: number, h: number) {
    this.target.setSize(w, h)
    this.pixel.value.set(1 / Math.max(1, w), 1 / Math.max(1, h))
  }
  render(scene: THREE.Scene, camera: THREE.Camera, box: THREE.Vector3, k: number, t: number) {
    const r = this.renderer
    this.flir.value = +state.flir
    this.haze.value = state.schlieren ? Math.min(1.2, 0.35 + (k - 293) / 550) : 0
    this.t.value = t * 4
    camera.updateMatrixWorld()
    this.inv.value.copy(camera.projectionMatrixInverse)
    this.proj.value.copy(camera.projectionMatrix)
    this.world.value.copy(camera.matrixWorld)
    this.eye.value.setFromMatrixPosition(camera.matrixWorld)
    this.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse)
    this.focus.value = -this.pos.copy(box).applyMatrix4(camera.matrixWorldInverse).z
    this.lens.value = +document.body.classList.contains('cinema')
    this.gloss.value = state.rain || state.sprinkler || state.hydrant ? 0.26 : 0
    this.shafts.value = +this.room
    this.quad.material =
      this.level && !state.flir && !state.schlieren && !state.stress ? this.enhanced : this.plain
    const p = this.pos.copy(box).project(camera)
    this.center.value.set(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5)
    r.setRenderTarget(this.target)
    r.render(scene, camera)
    r.setRenderTarget(null)
    this.quad.render(r)
  }
}
