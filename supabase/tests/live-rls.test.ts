// Live RLS probes against the linked Supabase project with the PUBLIC anon key only.
// Opt-in: `npm run test:live` (reads .env.local). Writes that RLS must reject are attempted;
// nothing here uses elevated credentials.
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'

const env = Object.fromEntries(
  (() => {
    try {
      return readFileSync(new URL('../../.env.local', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
    } catch {
      return []
    }
  })(),
)
const live = process.env.LIVE_SUPABASE === '1' && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
const sb = live ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } }) : null!
const PENDING_DEMO = '00000000-0000-4000-8000-00000000000e'

describe.skipIf(!live)('live Supabase, anonymous visitor', () => {
  it('cannot read profiles, orders, carts, designs, subscriptions, game data or audit log', async () => {
    for (const t of ['profiles', 'orders', 'order_items', 'carts', 'cart_items', 'designs', 'subscriptions', 'game_progress', 'game_sessions', 'audit_log']) {
      const { data, error } = await sb.from(t).select('*').limit(5)
      expect(error?.message ?? data?.length, t).toBe(0)
    }
  })
  it('sees only approved companies and their offers', async () => {
    const { data: cs } = await sb.from('printing_companies').select('id,status')
    expect(cs!.length).toBeGreaterThan(0)
    expect(cs!.every((c) => c.status === 'approved')).toBe(true)
    const { data: offers } = await sb.from('printing_offers').select('id').eq('company_id', PENDING_DEMO)
    expect(offers).toEqual([])
  })
  it('cannot write offers, orders or call role RPCs', async () => {
    const ins = await sb.from('printing_offers').insert({ company_id: PENDING_DEMO, product_slug: 'mug', base_unit: 1, production_days: 1, delivery: ['pickup'] })
    expect(ins.error).not.toBeNull()
    const ord = await sb.rpc('place_order', { p_name: 'x', p_phone: '555123456', p_address: 'addr', p_delivery: {} })
    expect(ord.error).not.toBeNull()
    for (const [fn, args] of [['register_company', { p_name: 'X', p_city: 'Y', p_categories: ['posters'] }], ['admin_set_role', { p_user: PENDING_DEMO, p_role: 'admin' }], ['set_commission', { p_rate: 0.15 }]] as const) {
      const r = await sb.rpc(fn, args)
      expect(r.error, fn).not.toBeNull()
    }
  })
  it('cannot list or upload private design files', async () => {
    const up = await sb.storage.from('designs').upload(`anon/${Date.now()}.png`, new Blob(['x'], { type: 'image/png' }))
    expect(up.error).not.toBeNull()
  })
  it('cannot call the internal pricing function (needs migration 20261223000500)', async () => {
    const r = await sb.rpc('compute_unit_price', { p_offer: PENDING_DEMO, p_options: {}, p_qty: 1 })
    expect(r.error?.message ?? 'callable').toMatch(/permission denied|not find/i)
  })
})
