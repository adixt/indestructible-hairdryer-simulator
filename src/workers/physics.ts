import { aquifer, curve, verticalMetres } from '../core/geology'
import { glassIndex } from '../core/parts'
import { Fire } from '../thermodynamics/fire'
import { Runoff } from '../thermodynamics/water'
import { sample as flowAt, type Frame } from '../fluids/field'
import { Sample } from '../thermodynamics/sample'
import { materials } from '../thermodynamics/materials'
import { ThermalSystem } from '../core/thermalSystem'
import { SimulationClock } from '../core/simulationClock'
import R from '@dimforge/rapier3d-compat'
import { initial, items, steps, center, samples, span, type Settings } from '../core/state'
import { ambient, boilingFlux, flux, wind, saturation } from '../core/thermodynamics'
import { actOf } from '../core/scaleDirector'
import { Structure } from './breakableStructures'
import { OrbitalFlight, elements, aero } from './orbitalFlight'
import { Flight, ContinentalFlight, energy, muzzle, radius, mu } from './rk4Ballistics'
import {
  T,
  EventBit as E,
  capacity,
  firstItem,
  stride,
  strength,
  stresses,
  surfaceK,
  deformation,
  widths,
  heights,
  kinds,
  deposits,
  temperatures,
  fractions,
} from './protocol'

function write(out: Float32Array, slot: number, b: R.RigidBody, base = 0) {
  const p = b.translation(),
    r = b.rotation(),
    i = base + slot * stride
  out[i] = p.x
  out[i + 1] = p.y
  out[i + 2] = p.z
  out[i + 3] = r.x
  out[i + 4] = r.y
  out[i + 5] = r.z
  out[i + 6] = r.w
}
type Item = {
  body: R.RigidBody
  kind: number
  sample: Sample
  furnace: boolean
  strain: number
  sx: number
  sy: number
}

export class Simulation {
  flow?: Frame
  world = new R.World({ x: 0, y: -9.81, z: 0 })
  box = this.world.createRigidBody(
    R.RigidBodyDesc.dynamic().setTranslation(0, 0.52, 0).setCcdEnabled(true),
  )
  shell = this.world.createCollider(R.ColliderDesc.cuboid(0.5, 0.5, 0.5).setMass(1200), this.box)
  structure = new Structure(this.world)
  door = this.world.createCollider(
    R.ColliderDesc.cuboid(0.06, 1.15, 0.6).setTranslation(-3, 1.15, 1.5),
  )
  terrain?: R.Collider
  heights: Float32Array = new Float32Array(samples ** 2)
  objects: Array<Item | undefined> = new Array(capacity)
  flight: Flight | OrbitalFlight = new Flight()
  s = initial()
  readonly thermal = new ThermalSystem()
  readonly clock = new SimulationClock()
  get k() {
    return this.thermal.shell
  }
  set k(value: number) {
    this.thermal.reset(this.s.mass, value)
    this.runoff = new Runoff()
  }
  get ceiling() {
    return this.thermal.air
  }
  fire = new Fire()
  runoff = new Runoff()
  get oxygen() {
    return this.fire.oxygen
  }
  pressure = 101300
  window = false
  flash = false
  erupted = false
  car = ambient
  lamp = 0
  carStage = 0
  events = 0
  fine = 0
  time = 0
  deep = 0
  hops = new ContinentalFlight()
  constructor(s: Settings) {
    this.setTerrain(this.heights)
    const starts: Record<string, number> = {
      haze: 338,
      flash: 1500,
      plasma: 16000,
      thunder: 95000,
      collapse: 1450,
      leiden: 873,
      metals: 2400,
      china: 4200,
      biomes: 48000,
    }
    this.k = starts[s.scenario] ?? ambient
    this.configure(s)
    if (s.scenario === 'metals') for (let i = 2; i <= 5; i++) this.spawn(i, true)
    if (s.scenario === 'thunder') this.events |= E.Shock
  }
  configure(s: Settings) {
    const launch = actOf(this.s) !== 4 || this.s.scenario === 'nd'
    if (s.mass !== this.s.mass) {
      this.thermal.reset(s.mass)
      this.runoff = new Runoff()
    }
    this.s = s
    this.shell.setMass(s.mass)
    this.box.wakeUp()
    this.door.setEnabled(!s.door && !(this.structure.mask & 112))
    if (actOf(s) === 4 && s.scenario !== 'nd' && launch) {
      this.k = Math.max(this.k, 95000)
      const historical = ['shallow', 'cannon', 'legacy'].includes(s.scenario)
      this.flight = historical ? new Flight() : new OrbitalFlight()
      if (s.scenario === 'circular' && this.flight instanceof OrbitalFlight) {
        this.flight.launch(Math.sqrt(mu / (radius + 400000)), 0, 51.6, 400000)
      } else {
        this.flight.launch(muzzle(s.depth, steps[s.step].p, s.mass, this.k))
        this.events |= E.Shock
      }
    }
    if (actOf(s) !== 4) this.flight = new Flight()
  }
  setTerrain(h: Float32Array) {
    if (this.terrain) this.world.removeCollider(this.terrain, true)
    this.heights = h
    this.deep = 0
    for (const y of h) this.deep = Math.max(this.deep, -y)
    this.terrain = this.world.createCollider(
      R.ColliderDesc.heightfield(samples - 1, samples - 1, h, {
        x: span,
        y: 1,
        z: span,
      }).setTranslation(center, 0, 0),
    )
  }
  spawn(kind: number, display = false) {
    if (kind < 0) {
      this.thermal.cool(220 * 52000, false)
      return
    }
    const i = this.objects.findIndex((o) => !o)
    if (i < 0) return
    const p = this.box.translation()
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setCcdEnabled(true)
        .setTranslation(
          p.x + (display ? (kind - 3.5) * 0.8 : 2),
          display ? 0.25 : p.y + 1,
          p.z + (display ? 1.2 : 1.75),
        ),
    )
    const shape = kind === 0 ? R.ColliderDesc.ball(0.26) : R.ColliderDesc.cuboid(0.2, 0.2, 0.2)
    this.world.createCollider(shape.setMass(items[kind].kg).setRestitution(0.22), body)
    if (!display) body.setLinvel({ x: -6, y: -1, z: -5.25 }, true)
    this.objects[i] = {
      body,
      kind,
      furnace: display,
      strain: 0,
      sx: 1,
      sy: 1,
      sample: new Sample(items[kind].material, items[kind].kg),
    }
  }
  blast(event: number, speed: number) {
    this.events |= event
    this.fine = 0.06
    this.box.applyImpulse({ x: speed * 90, y: speed * 1200, z: 0 }, true)
  }
  local(dt: number, p: number, out: Float32Array) {
    const s = this.s,
      pos = this.box.translation(),
      v = this.box.linvel()
    const vent = actOf(s) > 1 || this.window || s.door || !!(this.structure.mask & 639)
    this.pressure +=
      ((vent ? 101300 : 101300 * (1 + (0.25 * (this.ceiling - ambient)) / ambient)) -
        this.pressure) *
      dt *
      3
    this.fire.step(dt, Math.max(this.k, this.ceiling), vent, this.runoff.liquid)
    this.thermal.warmAir(this.fire.power * dt * 0.22)
    const flash =
      this.ceiling > 833.15 &&
      0.92 * 5.670374419e-8 * (this.ceiling ** 4 - ambient ** 4) > 20000 &&
      this.oxygen > 10 &&
      this.fire.power > 0
    if (flash && !this.flash) this.blast(E.Fire, 1)
    this.flash = flash
    const mask = this.structure.mask
    this.structure.step(dt, p, this.k, pos, this.pressure)
    if (!this.window && this.structure.mask & (1 << glassIndex)) {
      this.window = true
      this.events |= E.Glass
    }
    if ((mask ^ this.structure.mask) & ~(1 << glassIndex)) {
      this.events |= E.Collapse
      if (this.structure.mask & 112) this.door.setEnabled(false)
    }
    const carHeat = flux(p, (pos.x - 7) ** 2 + (pos.z - 0.5) ** 2) / 140
    this.car += (Math.min(this.k, ambient + carHeat) - this.car) * dt * 0.8
    if (this.carStage === 0 && this.car > 458) {
      this.carStage = 1
      this.events |= E.Glass
    }
    if (this.carStage === 1 && this.car > 593) {
      this.carStage = 2
      this.blast(E.Bleve, 3)
    }
    if (flux(p, (pos.x - 6) ** 2 + (pos.z + 3) ** 2) > 630 * 110)
      this.lamp = Math.min(1.1, this.lamp + dt * 0.28)
    const ix = Math.round(((pos.x - center) / span + 0.5) * (samples - 1)),
      iz = Math.round((pos.z / span + 0.5) * (samples - 1))
    if (this.heights[ix * samples + iz] < -0.1 && this.k > 1450 && pos.y < 0.5) {
      const submerged = Math.min(1, 0.5 - pos.y)
      const lift = 2600 * 9.81 * submerged
      this.box.applyImpulse(
        { x: -v.x * s.mass * dt, y: (lift - v.y * s.mass * 2.4) * dt, z: -v.z * s.mass * dt },
        true,
      )
    }
    if (!this.erupted && s.mass > 2600 && pos.y <= -aquifer && this.k > 1600) {
      this.erupted = true
      this.blast(E.Steam, (21 * s.mass) / 1200)
    }
    if (s.hydrant && this.k > 900 && pos.y < 4)
      this.box.applyImpulse({ x: 1200 * dt, y: boilingFlux(this.k) * 0.011 * dt, z: 0 }, true)
    if (s.step === 9 && pos.y < 0.55 && Math.abs(v.y) < 0.2) this.blast(E.Shock, 8)
    let remaining = this.thermal.emitted
    for (let i = 0; i < capacity; i++) {
      const o = this.objects[i]
      if (!o) continue
      const q = o.body.translation(),
        dx = q.x - pos.x,
        dz = q.z - pos.z,
        r = Math.hypot(dx, dz) + 0.3,
        d = Math.hypot(dx, q.y - pos.y, dz)
      const air = flowAt(this.flow, q.x, q.y, q.z)
      const speed = air ? Math.hypot(air.x, air.y, air.z) : wind(p, r)
      if (air) {
        const vel = o.body.linvel()
        const ux = air.x - vel.x,
          uy = air.y - vel.y,
          uz = air.z - vel.z
        const drag = Math.min(
          0.5 * items[o.kind].kg,
          0.5 * 1.2 * 0.16 * Math.hypot(ux, uy, uz) * dt,
        )
        o.body.applyImpulse({ x: ux * drag, y: uy * drag, z: uz * drag }, true)
      } else {
        const force = speed * dt * 2
        o.body.applyImpulse({ x: (-dx / r) * force, y: force * 1.6, z: (-dz / r) * force }, true)
      }
      const sample = o.sample
      sample.pressure = this.pressure
      const contact = !!this.shell.contactCollider(o.body.collider(0), 0.002)
      sample.exchange(dt, speed)
      // Only a fraction of this step's outgoing radiation reaches each sample.
      // Four equal ports in the demonstration furnace, no redistribution
      // when a port empties. Sandbox objects see a point source.
      const incident = o.furnace
        ? 0.25 * this.thermal.emitted * Math.max(0, 1 - (sample.k / this.k) ** 4)
        : flux(this.thermal.emitted, d * d) * sample.area * 0.25 * sample.material.emissivity
      const absorbed = Math.min(Math.max(0, remaining), incident, sample.maxHeat(this.pressure))
      remaining -= absorbed
      this.thermal.intercepted += absorbed
      sample.add(absorbed)
      const info = items[o.kind]
      if (sample.water) {
        const latent = info.kg * materials.water.vaporization
        const sensible = (sample.liquidAt(saturation(this.pressure)) - sample.h) * info.kg
        if (contact && o.kind === 1 && sample.fraction < 1) {
          const j = this.thermal.cool(
            Math.min(sample.contact(this.k, dt), sample.maxHeat(this.pressure)),
          )
          sample.add(j)
          continue
        }
        if (contact || sensible <= -latent + 1e-6) {
          // A ruptured balloon wets a small patch for a single splash.
          // Only the film heats up; bypass water drains at its inlet enthalpy.
          const splashSeconds = 1
          const film = sensible < 0 ? 1 : 0.05
          const j = contact
            ? this.thermal.cool(
                Math.max(
                  0,
                  Math.min(
                    film * (sensible + latent),
                    boilingFlux(this.k, this.pressure) * sample.area * 0.25 * splashSeconds,
                  ),
                ),
              )
            : 0
          const vapor = this.thermal.coolant.pass(
            info.kg * film,
            j,
            Math.max(-latent, sensible) * film,
          )
          if (film < 1) this.thermal.coolant.pass(info.kg * (1 - film), 0, 0)
          if (vapor > 0) this.blast(E.Steam, Math.min(16, vapor * 6))
        } else if (q.y > -12) continue
      } else {
        if (contact)
          sample.add(
            this.thermal.cool(
              Math.min(sample.maxHeat(this.pressure), sample.contact(this.k, dt)),
              false,
            ),
          )
        if (info.material === 'wood') {
          // Drying progress is irreversible. Dry material joins the pyrolysis bed.
          o.strain = Math.min(1, o.strain + (dt * Math.max(0, sample.k - 340)) / 145)
        }
        if (info.material === 'steel' || info.material === 'polymer') {
          const plastic = info.material === 'polymer'
          const soft = Math.max(
            0,
            Math.min(1, (sample.k - (plastic ? 350 : 760)) / (plastic ? 115 : 720)),
          )
          o.strain = Math.min(plastic ? 0.7 : 0.32, o.strain + dt * soft * (plastic ? 1.5 : 0.3))
          const expansion =
            1 + sample.material.expansion * Math.min(1800, Math.max(0, sample.k - ambient))
          const sx = expansion / Math.sqrt(1 - o.strain),
            sy = expansion * (1 - o.strain)
          if (Math.abs(sx - o.sx) + Math.abs(sy - o.sy) > 0.001) {
            o.sx = sx
            o.sy = sy
            const collider = o.body.collider(0)
            collider.setHalfExtents({ x: 0.2 * sx, y: 0.2 * sy, z: 0.2 * sx })
            collider.setMass(info.kg)
            o.body.recomputeMassPropertiesFromColliders()
          }
        }
        if (o.kind === 7 && sample.k > 593) this.blast(E.Bleve, 12)
        else if (o.kind >= 2 && o.kind <= 5 && sample.fraction >= 1) {
          write(out, firstItem + i, o.body)
          out[deposits + i] = info.kg
        } else if (o.kind === 6 && o.strain >= 1 && sample.k > 510) this.fire.fuel += info.kg
        else if (info.material === 'polymer' && sample.k > 650) this.fire.gas += info.kg
        else if (q.y > -12) continue
      }
      this.world.removeRigidBody(o.body)
      this.objects[i] = undefined
    }
    this.thermal.intercepted += this.runoff.step(
      dt,
      this.thermal.coolant,
      this.ceiling,
      vent,
      pos.x,
      pos.z,
      (remaining * 0.05) / (1 + pos.y ** 2),
      this.pressure,
    )
    this.world.timestep = dt
    this.world.step()
  }
  tick(dt: number, out: Float32Array) {
    const s = this.s,
      p = steps[s.step].p,
      act = actOf(s),
      f = this.flight
    out.fill(0)
    const wetArea = +s.sprinkler * 0.12 + +s.rain * 0.06 + +s.hydrant * 0.25
    this.clock.advance(
      s.paused ? 0 : dt,
      () => act <= 2 && this.fine > 0,
      (h) => {
        const vent = act > 1 || this.window || s.door || !!(this.structure.mask & 127)
        this.thermal.advance(h, p, wetArea, vent, this.pressure, wind(p, 0))
        this.time += h
        if (act <= 2) {
          this.fine = Math.max(0, this.fine - h)
          this.local(h, p, out)
        } else if (act === 3) {
          if (this.hops.tick(h, s.mass, p)) this.events |= E.Impact
        } else {
          const was = f.flying
          if (f instanceof OrbitalFlight) this.thermal.heatShell(f.tick(h, s.mass))
          else f.tick(h, s.mass)
          if (was && !f.flying) this.events |= E.Impact
        }
      },
    )
    if (act <= 2) {
      write(out, 0, this.box)
      out[T.Weakest] = 1
      for (let i = 0; i < this.structure.pieces.length; i++) {
        const piece = this.structure.pieces[i]
        out[stresses + i] = piece.stress
        out[surfaceK + i] = piece.k
        if (piece.fragments.length) {
          for (const body of piece.fragments) write(out, out[T.Fragments]++, body, T.Debris)
        } else {
          write(out, i + 1, piece.body)
          out[T.Weakest] = Math.min(out[T.Weakest], piece.strength)
        }
        out[T.MaxStress] = Math.max(out[T.MaxStress], piece.stress)
        out[strength + i] = piece.strength
      }
      for (let i = 0; i < capacity; i++) {
        const o = this.objects[i]
        if (o) {
          write(out, firstItem + i, o.body)
          out[deformation + i] = o.strain
          out[widths + i] = o.sx
          out[heights + i] = o.sy
          out[kinds + i] = o.kind + 1
          out[temperatures + i] = o.sample.k
          out[fractions + i] = o.sample.fraction
        }
      }
    } else if (act === 3) {
      out[0] = this.hops.x
      out[1] = 1 + curve(this.hops.x, 0) + this.hops.vertical.h / verticalMetres
      out[T.Distance] = this.hops.distance
      out[T.Horizontal] = this.hops.horizontalSpeed
      out[T.Ground] = this.hops.ground
      out[T.Clearance] = this.hops.clearance
      out[6] = 1
    } else {
      if (f instanceof OrbitalFlight) {
        const air = aero(f.h, f.v),
          orbit = elements(f.r, f.velocity)
        out[T.Spatial] = 1
        out[T.FlightTime] = f.time
        out[T.Radial] = f.radial
        out[T.AirDensity] = air.rho
        out[T.AeroPower] = air.heat
        out[T.AeroJ] = this.thermal.aerodynamic
        out[T.Eccentricity] = orbit.e
        out[T.Periapsis] = orbit.peri
        out[T.Apoapsis] = orbit.apo ?? -radius
        out[T.Period] = orbit.period ?? 0
        out[T.Inclination] = orbit.inclination
        out.set(f.r, T.Position)
        if (f.h < 100000) {
          out[0] = f.r[0] / 2200
          out[1] = 0.6 + f.h / 2200
          out[2] = f.r[2] / 2200
        } else {
          const scale = 75 / radius
          out[0] = f.r[0] * scale
          out[1] = f.r[1] * scale - 75
          out[2] = f.r[2] * scale
        }
      } else out[1] = 0.6 + Math.min(150, f.h / 2200)
      out[6] = 1
    }
    out[T.Temp] = this.k
    out[T.Ceiling] = this.ceiling
    out[T.Pressure] = this.pressure
    out[T.Oxygen] = this.oxygen
    out[T.Window] = +this.window
    out[T.Flash] = +this.flash
    out[T.Mask] = this.structure.mask
    out[T.Car] = this.carStage
    out[T.Lamp] = this.lamp
    out[T.Blast] = this.events
    out[T.Erup] = +this.erupted
    out[T.H] = act === 3 ? this.hops.vertical.h : f.h
    out[T.V] = act === 3 ? this.hops.speed : f.v
    out[T.Q] = f.maxQ
    out[T.Scale] = act === 3 ? this.hops.scale : f.scale
    out[T.Energy] = energy(f.h, f.v)
    out[T.Biome] = this.hops.biome
    out[T.Steam] = this.thermal.waterPower
    out[T.Core] = this.thermal.core
    out[T.InputJ] = this.thermal.input
    out[T.StoredJ] = this.thermal.change
    out[T.RadiatedJ] = this.thermal.radiated
    out[T.VentilatedJ] = this.thermal.ventilated
    out[T.WaterJ] = this.thermal.water
    out[T.ContactJ] = this.thermal.contactJ
    out[T.InterceptedJ] = this.thermal.intercepted
    out[T.WaterIn] = this.thermal.coolant.supplied
    out[T.Vapor] = this.thermal.coolant.vapor
    out[T.Drain] = this.thermal.coolant.drain
    out[T.Fuel] = this.fire.fuel
    out[T.Char] = this.fire.char
    out[T.FireW] = this.fire.power
    out[T.FireJ] = this.thermal.combustion
    out[T.SootRate] = this.fire.sootRate
    out[T.Lower] = this.fire.lower
    out[T.Upper] = this.fire.upper
    out[T.Liquid] = this.runoff.liquid
    out[T.GasWater] = this.runoff.vapor
    out[T.Fog] = this.runoff.fog
    out[T.Outlet] = this.runoff.outlet
    out[T.Exhausted] = this.runoff.exhausted
    out[T.CondensedJ] = this.runoff.latentJ
    out[T.Reboiled] = this.runoff.evaporated
    out.set(this.runoff.cells, T.Pool)
    out[T.ResidualJ] = this.thermal.residual
    out[T.Time] = this.time
    out[T.Crater] = this.deep
    if (!out.every(Number.isFinite)) throw RangeError('Niestabilność fizyki')
    this.events = 0
  }
}
