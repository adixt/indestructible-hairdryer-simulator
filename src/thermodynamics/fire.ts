// Lumped fuel bed, two well-mixed smoke zones. Masses in kg, power in W.
export class Fire {
  fuel = 6
  gas = 0
  char = 0
  oxygen = 20.9
  power = 0
  sootRate = 0
  lower = 0
  upper = 0
  escaped = 0
  step(dt: number, k: number, vent: boolean, wet: number) {
    const exchange = vent ? 0.85 : 0
    this.oxygen += (20.9 - this.oxygen) * (1 - Math.exp(-exchange * dt))
    const heat = Math.max(0, Math.min(1, (k - 510) / 420))
    const pyro = Math.min(this.fuel, (dt * 0.16 * heat) / (1 + wet * 8))
    this.fuel -= pyro
    this.char += 0.22 * pyro
    this.gas += 0.78 * pyro
    const air = Math.max(0, Math.min(1, (this.oxygen - 10) / 10))
    const burnt =
      k > 610 ? Math.min(this.gas, 0.19 * air * dt, Math.max(0, (this.oxygen - 10) / 18)) : 0
    this.gas -= burnt
    this.oxygen -= 18 * burnt
    this.power = (burnt * 16e6) / dt
    this.sootRate = (burnt * (0.018 + 0.06 * (1 - air)) + 0.004 * pyro) / dt
    this.lower += this.sootRate * dt
    const rise = this.lower * (1 - Math.exp(-dt * (0.45 + heat * 1.6)))
    this.lower -= rise
    this.upper += rise
    const loss = 1 - Math.exp(-exchange * dt)
    this.escaped += loss * (this.upper + 0.4 * this.lower)
    this.upper *= 1 - loss
    this.lower *= 1 - 0.4 * loss
    this.gas *= 1 - loss
  }
}
