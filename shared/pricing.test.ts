import { describe, expect, it } from 'vitest'
import { commission, lineTotal, unitPrice } from './pricing'

const tiers = [
  { minQty: 10, discountBps: 500 },
  { minQty: 50, discountBps: 1200 },
]

describe('pricing', () => {
  it('applies option factors', () => {
    expect(unitPrice({ baseUnit: 2000, factors: [1.5, 1.2], qty: 1, tiers })).toBe(3600)
  })
  it('applies the best matching tier only', () => {
    expect(unitPrice({ baseUnit: 1000, factors: [], qty: 9, tiers })).toBe(1000)
    expect(unitPrice({ baseUnit: 1000, factors: [], qty: 10, tiers })).toBe(950)
    expect(unitPrice({ baseUnit: 1000, factors: [], qty: 75, tiers })).toBe(880)
  })
  it('rounds to whole tetri and multiplies by quantity', () => {
    expect(lineTotal({ baseUnit: 333, factors: [1.1], qty: 3, tiers: [] })).toBe(366 * 3)
  })
  it('computes commission in tetri', () => {
    expect(commission(10001, 0.15)).toBe(1500)
  })
})
