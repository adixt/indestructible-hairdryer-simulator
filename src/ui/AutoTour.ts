import { initial, state } from '../core/state'
export const scenarios: Record<string, [string, number]> = {
  haze: ['Schlieren · 1,875 kW', 1],
  flash: ['Rozgorzenie', 4],
  plasma: ['Kula plazmy', 8],
  thunder: ['Grom z 2 km', 12],
  collapse: ['Zawalenie pokoju', 4],
  leiden: ['Efekt Leidenfrosta', 3],
  metals: ['Topnienie metali', 5],
  china: ['Syndrom chiński', 6],
  biomes: ['Kontrast biomów', 11],
  circular: ['Orbita kołowa · 400 km', 13],
  shallow: ['Płytki strzał · 5 m · historyczny', 13],
  cannon: ['Armata · 90 m · historyczny', 13],
  nd: ['Test filtra ND', 1],
}
const durations = [5, 7, 12, 10, 16]
const tour = ['haze', 'flash', 'china', 'biomes', 'cannon']
const captions = [
  'Gradient gęstości rozgrzanego powietrza zakrzywia światło.',
  'Gorące gazy pod sufitem wywołują rozgorzenie.',
  'Pudełko cięższe od magmy zanurza się aż do wód gruntowych.',
  'Porównaj wysokości odbić od lodu, tajgi i skały.',
  'Słup wody zwiększa odrzut. Obserwuj energię po przekroczeniu 100 km.',
]
export class AutoTour {
  index = -1
  elapsed = 0
  constructor(
    private sync: () => void,
    private caption: HTMLElement,
  ) {}
  stop() {
    this.index = -1
    this.caption.hidden = true
  }
  start() {
    this.index = 0
    this.run(tour[0])
  }
  run(key: string) {
    this.elapsed = 0
    Object.assign(state, initial(), {
      epoch: state.epoch + 1,
      flow: state.flow,
      scenario: key,
      step: scenarios[key]?.[1] ?? 1,
    })
    state.schlieren = key === 'haze'
    state.stress = key === 'collapse'
    state.rain = key === 'leiden'
    if (key === 'china') {
      state.slice = true
      state.mass = 4500
    }
    if (key === 'shallow') state.depth = 5
    if (this.index >= 0) {
      this.caption.hidden = false
      this.caption.textContent = captions[this.index]
    }
    this.sync()
  }
  tick(dt: number) {
    this.elapsed += dt
    if (state.scenario === 'nd' && state.step < 13 && this.elapsed > 0.75) {
      this.elapsed = 0
      state.step++
      this.sync()
    }
    if (this.index >= 0 && this.elapsed > durations[this.index]) {
      if (++this.index >= tour.length) {
        this.stop()
        this.sync()
      } else this.run(tour[this.index])
    }
  }
}
