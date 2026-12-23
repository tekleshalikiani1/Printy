// Single source of truth for prices (ARCHITECTURE.md §4). Amounts are integer tetri.
export interface QuantityTier {
  minQty: number
  discountBps: number // 100 bps = 1%
}

export interface PriceInput {
  baseUnit: number
  factors: number[]
  qty: number
  tiers: QuantityTier[]
}

export function bestTier(qty: number, tiers: QuantityTier[]): QuantityTier | undefined {
  return tiers.filter((t) => qty >= t.minQty).sort((a, b) => b.minQty - a.minQty)[0]
}

export function unitPrice({ baseUnit, factors, qty, tiers }: PriceInput): number {
  const raw = factors.reduce((acc, f) => acc * f, baseUnit)
  const discount = bestTier(qty, tiers)?.discountBps ?? 0
  return Math.round((raw * (10000 - discount)) / 10000)
}

export function lineTotal(input: PriceInput): number {
  return unitPrice(input) * input.qty
}

export function commission(itemSubtotal: number, rate: number): number {
  return Math.round(itemSubtotal * rate)
}
