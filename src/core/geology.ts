// Distances in scene units, elevations in metres above mean sea level.
export const horizontalMetres = 1200,
  verticalMetres = 120
export const strata = [
  { name: 'Nawierzchnia', base: 0.22, rate: 1.25, color: 0xb67447 },
  { name: 'Podbudowa', base: 1.1, rate: 0.83, color: 0x868c94 },
  { name: 'Grunt', base: 3.8, rate: 1, color: 0x73432a },
  { name: 'Warstwa wodonośna', base: 4.55, rate: 1.42, color: 0x259cba },
  { name: 'Skała macierzysta', base: 6, rate: 0.51, color: 0x413e43 },
]
export const aquifer = strata[2].base
export const layerAt = (depth: number) => strata.find((l) => depth < l.base) ?? strata[4]
export const biomeAt = (x: number) => (x < -30 ? 0 : x < 30 ? 1 : 2)
export function elevation(x: number, z: number) {
  const hills =
    125 + 55 * Math.cos(0.115 * x) * Math.cos(0.22 * z) + 32 * Math.sin(0.28 * x + 0.17 * z)
  const ridges = (0.5 + 0.5 * Math.sin(0.42 * x + 0.19 * z) * Math.cos(0.43 * z)) ** 2
  const range = Math.exp(-((x - 55) ** 2 / 710 + (z + 12) ** 2 / 80))
  const glacier = Math.exp(-((x + 62) ** 2 / 480 + (z + 10) ** 2 / 72))
  const coast = Math.max(0, z - 8 - 4 * Math.sin(x * 0.13))
  return hills + range * (620 + 1400 * ridges) + glacier * (430 + 670 * ridges) - coast ** 2 * 4
}
export const curve = (x: number, z: number) =>
  -((x * x + z * z) * horizontalMetres ** 2) / (2 * 6371000 * verticalMetres)
export const surface = (x: number, z: number) => curve(x, z) + elevation(x, z) / verticalMetres
