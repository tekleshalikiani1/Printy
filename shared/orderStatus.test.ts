import { describe, expect, it } from 'vitest'
import { canTransition, nextStatuses } from './orderStatus'

describe('order status machine', () => {
  it('lets a company accept a paid order but not skip to shipped', () => {
    expect(canTransition('paid', 'in_production', 'company')).toBe(true)
    expect(canTransition('paid', 'shipped', 'company')).toBe(false)
  })
  it('only the customer can open a dispute', () => {
    expect(canTransition('delivered', 'disputed', 'company')).toBe(false)
    expect(canTransition('delivered', 'disputed', 'customer')).toBe(true)
  })
  it('closed orders have no next status', () => {
    expect(nextStatuses('completed', 'admin')).toEqual([])
  })
})
