import { materials, sensible, temperature } from './materials'

// Broad effective enthalpy bands, not an equilibrium chemistry solver.
// J/kg of air, linear progress in each temperature interval.
export function gasEnergy(k: number) {
  const progress = (start: number, width: number) => Math.min(1, Math.max(0, (k - start) / width))
  return sensible(materials.air, k) + 30e6 * progress(2500, 6500) + 95e6 * progress(10000, 15000)
}
export function gasTemperature(h: number) {
  if (h <= gasEnergy(2500)) return temperature(materials.air, h)
  let lo = 2500
  for (const hi of [9000, 10000, 25000]) {
    if (h <= gasEnergy(hi))
      return lo + ((hi - lo) * (h - gasEnergy(lo))) / (gasEnergy(hi) - gasEnergy(lo))
    lo = hi
  }
  return temperature(materials.air, h - 125e6)
}
