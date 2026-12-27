// Fixed 8 ms ticks with event-driven refinement. Retain the fractional time.
export class SimulationClock {
  private remaining = 0
  advance(seconds: number, fine: () => boolean, step: (dt: number) => void) {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 1)
      throw RangeError('Nieprawidłowy czas klatki')
    this.remaining += seconds
    while (this.remaining >= 0.008 - 1e-12) {
      let units = 16
      while (units > 0) {
        const n = fine() ? 1 : units
        step(n * 0.0005)
        units -= n
      }
      this.remaining = Math.max(0, this.remaining - 0.008)
    }
  }
}
