import * as THREE from 'three/webgpu'
import { float, hash, instanceIndex, mix, positionLocal, uniform, uv, vec3 } from 'three/tsl'
import { state } from '../core/state'

// Stateless GPU trajectories keep the same particle budget on both backends.
export class Particles {
  readonly drift = uniform(new THREE.Vector3())
  private bounce = uniform(0)
  private time = uniform(0)
  private wet = uniform(0)
  private plasma = uniform(0)
  private burning = uniform(0)
  private splashUntil = 0
  mesh: THREE.InstancedMesh
  constructor() {
    const m = new THREE.MeshBasicNodeMaterial()
    const id = instanceIndex
    const a = hash(id).mul(6.283),
      r = hash(id.add(13)),
      seed = hash(id.add(117))
    const life = this.time.mul(r.add(0.4)).add(seed).fract()
    const spark = r.greaterThan(0.85)
    const rise = life.mul(spark.select(3, 1.8)).add(0.44)
    const spread = r
      .mul(0.65)
      .mul(life.oneMinus())
      .add(life.mul(spark.select(1.3, 0.25)))
    const fire = vec3(a.cos().mul(spread), rise, a.sin().mul(spread)).add(
      this.drift.mul(life.mul(0.32)),
    )

    const impact = life.sub(0.72).max(0).div(0.28)
    const rebound = impact.mul(impact.oneMinus()).mul(this.bounce.add(0.5))
    const radius = r.mul(2.6).add(impact.mul(seed).mul(0.7))
    const rain = vec3(
      a.cos().mul(radius),
      float(0.72).sub(life).max(0).mul(5).add(rebound).sub(0.445),
      a.sin().mul(radius),
    )
    const drop = seed.lessThan(0.7).and(this.wet.greaterThan(0))
    const size = drop.select(0.028, spark.select(0.016, life.oneMinus().mul(0.09)))
    m.positionNode = mix(fire, rain, float(drop)).add(positionLocal.mul(size))
    const flame = mix(vec3(5, 1.4, 0.12), vec3(0.9, 0.04, 0.005), life)
    m.colorNode = drop.select(vec3(0.35, 0.8, 1.5), mix(flame, vec3(0.8, 1.4, 2), this.plasma))
    m.opacityNode = uv()
      .sub(0.5)
      .length()
      .mul(2)
      .oneMinus()
      .clamp()
      .mul(0.36)
      .mul(drop.select(1, this.burning))
    m.transparent = true
    m.depthWrite = false
    m.side = THREE.DoubleSide
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(), m, 250000)
    this.mesh.frustumCulled = false
    // Identity instances, all displacement happens in the vertex shader.
  }
  update(
    pos: THREE.Vector3,
    k: number,
    t: number,
    count: number,
    burst: boolean,
    film: boolean,
    power: number,
  ) {
    this.mesh.position.copy(pos)

    if (t < this.time.value) this.splashUntil = 0
    if (burst) this.splashUntil = t + 0.42
    this.bounce.value = +film
    this.time.value = t
    this.wet.value = +(t < this.splashUntil || state.rain || state.sprinkler || state.hydrant)
    this.plasma.value = +(k > 15000)
    this.burning.value = Math.max(this.plasma.value, Math.min(1, power / 180000))
    this.mesh.visible = !!this.burning.value || !!this.wet.value
    this.mesh.count = Math.min(count, Math.floor(count * Math.max(0.06, Math.min(1, k / 18000))))
  }
}
