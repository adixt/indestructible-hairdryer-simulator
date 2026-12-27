// SI. cp(T) is linear from 293.15 K to limit, constant above that.
// Missing transitions (e.g. wood decomposition) are deliberately not invented.
export interface Material {
  density: number
  cp: number
  slope: number
  limit: number
  conductivity: number
  emissivity: number
  expansion: number
  strength: number
  melt?: number
  fusion?: number
  boil?: number
  vaporization?: number
}
function solid(
  density: number,
  cp: number,
  slope: number,
  limit: number,
  conductivity: number,
  emissivity: number,
  expansion: number,
  strength: number,
  fusion?: number,
  boil?: number,
  vaporization?: number,
): Material {
  return {
    density,
    cp,
    slope,
    limit,
    conductivity,
    emissivity,
    expansion: expansion * 1e-6,
    strength: strength * 1e6,
    ...(fusion ? { melt: limit, fusion, boil, vaporization } : {}),
  }
}
export const materials = {
  water: { ...solid(998, 4180, 0, 373.15, 0.6, 0.96, 210, 0), boil: 373.15, vaporization: 2257000 },
  ice: solid(917, 2090, 0, 273.15, 2.2, 0.97, 51, 1, 333500),
  air: solid(1.204, 1005, 0.13, 1800, 0.026, 0, 3411, 0),
  wood: solid(600, 1600, 1.5, 500, 0.15, 0.9, 5, 40),
  concrete: solid(2300, 880, 0.4, 800, 1.7, 0.94, 10, 30),
  glass: solid(2500, 840, 0.25, 850, 1, 0.9, 9, 45),
  steel: solid(7850, 470, 0.16, 1811, 45, 0.75, 12, 250, 247000, 3134, 6090000),
  aluminium: solid(2700, 897, 0.4, 933.47, 237, 0.33, 23, 70, 397000, 2792, 10500000),
  copper: solid(8960, 385, 0.11, 1357.77, 401, 0.25, 17, 210, 205000, 2835, 4730000),
  tungsten: solid(19250, 134, 0.018, 3695, 174, 0.35, 4.5, 550, 192000, 5828, 4480000),
  lead: solid(11340, 130, 0.05, 600.61, 35, 0.48, 29, 18, 23020, 2022, 870000),
  polymer: solid(950, 1900, 2, 400, 0.4, 0.92, 150, 25),
  rock: solid(2700, 790, 0.3, 1250, 2.5, 0.9, 8, 120),
} satisfies Record<string, Material>
export type Substance = keyof typeof materials
const ref = 293.15
export function sensible(m: Material, k: number) {
  const d = k - ref,
    u = Math.min(d, Math.max(0, m.limit - ref))
  return m.cp * d + m.slope * u * (d - 0.5 * u)
}
export function temperature(m: Material, h: number) {
  const d = Math.max(0, m.limit - ref),
    cap = sensible(m, m.limit)
  if (h >= cap) return m.limit + (h - cap) / (m.cp + m.slope * d)
  return ref + (2 * h) / (m.cp + Math.sqrt(m.cp * m.cp + 2 * m.slope * h))
}
export function relativeStrength(m: Material, k: number) {
  return Math.max(0, Math.min(1, 1 - (Math.max(0, k - ref) / Math.max(1, m.limit - ref)) ** 2))
}
