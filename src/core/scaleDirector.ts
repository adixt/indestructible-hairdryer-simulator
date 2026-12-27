import type { Settings } from './state'

export const acts = ['Pokój', 'Ulica', 'Kontynent', 'Orbita']
export const entry = [1, 5, 11, 13]
export function actOf(s: Settings) {
  if (s.step === 13 || s.scenario === 'nd') return 4
  if (s.step >= 10) return 3
  if (s.step >= 5 && s.scenario !== 'metals') return 2
  return 1
}
export function exposure(power: number) {
  return Math.min(32, 10 + Math.log10(1 + power / 1000) * 1.69)
}
