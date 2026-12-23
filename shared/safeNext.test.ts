import { describe, expect, it } from 'vitest'
import { safeNext } from './safeNext'

describe('safeNext (open-redirect guard)', () => {
  it('keeps same-site paths and rejects others', () => {
    expect(safeNext('/checkout', '/')).toBe('/checkout')
    for (const bad of ['//evil.com', '/\\\\evil.com', 'https://evil.com', 'javascript:alert(1)', '', null]) expect(safeNext(bad, '/x')).toBe('/x')
  })
})
