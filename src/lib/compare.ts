import { bestTier } from '@shared/pricing'
import type { Offering, Product } from '@/data/catalog'
import { priceFor, useStore } from './store'

export const defaultOptions = (p: Product) => Object.fromEntries(p.options.map((g) => [g.id, g.values[0].id]))

export interface CompareRow {
  offering: Offering
  unit: number
  total: number
  discountPct: number
  cheapest: boolean
  fastest: boolean
}

/** Public offerings for a product, priced for the exact selection (same math as checkout). */
export function useComparison(product: Product | undefined, options: Record<string, string>, qty: number, sort: 'price' | 'time' = 'price'): CompareRow[] {
  const { publicOfferings } = useStore()
  if (!product) return []
  const rows = publicOfferings
    .filter((o) => o.productSlug === product.slug)
    .map((o) => {
      const p = priceFor(o, options, qty)
      return { offering: o, unit: p.unit, total: p.total, discountPct: (bestTier(qty, o.tiers)?.discountBps ?? 0) / 100, cheapest: false, fastest: false }
    })
  if (!rows.length) return rows
  const minPrice = Math.min(...rows.map((r) => r.unit))
  const minDays = Math.min(...rows.map((r) => r.offering.productionDays))
  for (const r of rows) {
    r.cheapest = r.unit === minPrice
    r.fastest = r.offering.productionDays === minDays
  }
  return rows.sort((a, b) => (sort === 'price' ? a.unit - b.unit || a.offering.productionDays - b.offering.productionDays : a.offering.productionDays - b.offering.productionDays || a.unit - b.unit))
}
