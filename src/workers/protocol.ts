import type { Settings } from '../core/state'
import { parts, fragmentCount } from '../core/parts'

// Positions in metres followed by xyzw rotations. Slot 0 is always the box.
export const stride = 7,
  firstItem = parts.length + 1,
  capacity = 24
export const strength = (firstItem + capacity) * stride
export const kinds = strength + parts.length
export const deposits = kinds + capacity
export const temperatures = deposits + capacity,
  fractions = temperatures + capacity
export const deformation = fractions + capacity
export const widths = deformation + capacity
export const heights = widths + capacity
export const stresses = heights + capacity,
  surfaceK = stresses + parts.length
export enum T {
  Temp = 512,
  Ceiling,
  Pressure,
  Oxygen,
  Window,
  Flash,
  Mask,
  Car,
  Lamp,
  Blast,
  Erup,
  H,
  V,
  Q,
  Scale,
  Energy,
  Biome,
  Steam,
  Time,
  Crater,
  Core,
  InputJ,
  StoredJ,
  RadiatedJ,
  VentilatedJ,
  WaterJ,
  ResidualJ,
  ContactJ,
  InterceptedJ,
  WaterIn,
  Vapor,
  Drain,
  Fuel,
  Char,
  FireW,
  FireJ,
  SootRate,
  Lower,
  Upper,
  Liquid,
  GasWater,
  Fog,
  Outlet,
  Exhausted,
  CondensedJ,
  Reboiled,
  Pool,
  Distance = Pool + 144,
  Horizontal,
  Ground,
  Clearance,
  Spatial,
  FlightTime,
  AirDensity,
  AeroPower,
  AeroJ,
  Radial,
  Eccentricity,
  Periapsis,
  Apoapsis,
  Period,
  Inclination,
  Position,
  Fragments = Position + 3,
  MaxStress,
  Weakest,
  Debris,
  Count = Debris + fragmentCount * stride,
}
if (surfaceK + parts.length > T.Temp) throw Error('Przepełnienie bufora fizyki')
export enum EventBit {
  Shock = 1,
  Glass = 2,
  Fire = 4,
  Bleve = 8,
  Steam = 16,
  Collapse = 32,
  Impact = 64,
}
export type Message =
  | { type: 'flow'; frame?: import('../fluids/field').Frame; epoch: number }
  | { type: 'tick'; dt: number; buffer: Float32Array<ArrayBuffer> }
  | { type: 'settings'; settings: Settings }
  | { type: 'item'; kind: number }
  | { type: 'terrain'; heights: Float32Array; epoch: number }
export type Reply = { epoch: number; buffer: Float32Array<ArrayBuffer> }
