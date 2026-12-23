// Critical authorization rules, run against the real migration files in PGlite (Postgres in
// WASM) with a test-only shim for Supabase's auth/storage schemas. See SETUP.md.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { transitions } from '../../shared/orderStatus'

const dir = join(import.meta.dirname, '..')
const read = (p: string) => readFileSync(join(dir, p), 'utf8')

const U = {
  alice: '11111111-1111-4111-8111-111111111111', // customer
  bob: '22222222-2222-4222-8222-222222222222', // customer
  printer: '33333333-3333-4333-8333-333333333333', // owner of an approved company
  other: '44444444-4444-4444-8444-444444444444', // owner of a second company
  admin: '55555555-5555-4555-8555-555555555555',
}
const DEMO_A = '00000000-0000-4000-8000-00000000000a'

let db: PGlite

async function as<T>(user: keyof typeof U | 'anon' | 'service', fn: () => Promise<T>): Promise<T> {
  if (user === 'anon') await db.exec(`set role anon; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claim.role', 'anon', false);`)
  else if (user === 'service') await db.exec(`set role service_role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claim.role', 'service_role', false);`)
  else await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${U[user]}', false); select set_config('request.jwt.claim.role', 'authenticated', false);`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role;')
  }
}
const rows = async (sql: string, params: unknown[] = []) => (await db.query<Record<string, unknown>>(sql, params)).rows

beforeAll(async () => {
  db = new PGlite()
  await db.exec(read('tests/supabase-shim.sql'))
  for (const f of readdirSync(join(dir, 'migrations')).sort()) await db.exec(read(`migrations/${f}`))
  await db.exec(read('tests/grants.sql'))
  await db.exec(read('seed.sql'))
  for (const [name, id] of Object.entries(U))
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${name}@test.local`, name === 'alice' ? { role: 'admin', display_name: 'Alice' } : {}])
  await db.exec(`update public.profiles set role = 'admin' where id = '${U.admin}';`) // bootstrap as owner, like SETUP.md

  // printer and other register companies; admin approves only printer's
  const cid = await as('printer', () => rows(`select public.register_company('Test Print Co 1', 'Tbilisi', array['posters'])`))
  await as('other', () => rows(`select public.register_company('Test Print Co 2', 'Batumi', array['mugs'])`))
  await as('admin', () => rows(`select public.admin_set_company_status($1, 'approved')`, [cid[0].register_company]))
  await as('printer', () => rows(`insert into public.printing_offers (company_id, product_slug, base_unit, production_days, delivery) values (public.my_company_id(), 'poster', 1000, 2, '{pickup}')`))
}, 60_000)

async function aliceOrdersPoster(qty = 2) {
  return as('alice', async () => {
    const cart = await rows(`insert into public.carts (user_id) values (auth.uid()) on conflict (user_id) do update set updated_at = now() returning id`)
    const offer = await rows(`select o.id from public.printing_offers o join public.printing_companies c on c.id = o.company_id where c.name = 'Test Print Co 1'`)
    await rows(`insert into public.cart_items (cart_id, offer_id, options, qty) values ($1, $2, '{"size":"a2","paper":"matte"}', $3)`, [cart[0].id, offer[0].id, qty])
    const r = await rows(`select public.place_order('Alice', '555123456', 'Tbilisi, Rustaveli 1', jsonb_build_object((select company_id::text from public.printing_offers where id = $1), 'pickup')) as id`, [offer[0].id])
    return r[0].id as string
  })
}

describe('roles cannot be escalated', () => {
  it('signup metadata cannot grant admin', async () => {
    expect((await rows(`select role from public.profiles where id = $1`, [U.alice]))[0].role).toBe('customer')
  })
  it('a user cannot change their own role', async () => {
    await expect(as('alice', () => rows(`update public.profiles set role = 'admin' where id = auth.uid()`))).rejects.toThrow(/not allowed/)
  })
  it('a non-admin cannot call admin_set_role', async () => {
    await expect(as('alice', () => rows(`select public.admin_set_role($1, 'admin')`, [U.alice]))).rejects.toThrow(/admin only/)
  })
  it('anon cannot execute role-changing RPCs at all', async () => {
    await expect(as('anon', () => rows(`select public.register_company('X Co', 'Tbilisi', array['posters'])`))).rejects.toThrow(/permission denied/)
  })
  it('a company owner cannot approve itself', async () => {
    await expect(as('other', () => rows(`update public.printing_companies set status = 'approved' where owner_id = auth.uid()`))).rejects.toThrow(/not allowed/)
  })
})

describe('profiles and catalog visibility', () => {
  it('anon cannot read profiles; users see only their own', async () => {
    expect(await as('anon', () => rows(`select * from public.profiles`))).toHaveLength(0)
    expect(await as('bob', () => rows(`select id from public.profiles`))).toEqual([{ id: U.bob }])
  })
  it('offers of pending companies are hidden from the public', async () => {
    const names = await as('anon', () => rows(`select c.name from public.printing_offers o join public.printing_companies c on c.id = o.company_id`))
    expect(names.map((r) => r.name)).not.toContain('დემო სტამბა E') // seeded as pending
    expect(names.map((r) => r.name)).toContain('Test Print Co 1')
  })
})

describe('printing companies see only their own data', () => {
  it('cannot create an offer for another company', async () => {
    await expect(
      as('other', () => rows(`insert into public.printing_offers (company_id, product_slug, base_unit, production_days, delivery) values ($1, 'mug', 500, 1, '{pickup}')`, [DEMO_A])),
    ).rejects.toThrow(/row-level security/)
  })
  it('cannot update another company offer (zero rows affected)', async () => {
    await as('other', () => rows(`update public.printing_offers set base_unit = 1 where company_id = $1`, [DEMO_A]))
    expect((await rows(`select min(base_unit) as m from public.printing_offers where company_id = $1`, [DEMO_A]))[0].m).not.toBe(1)
  })
  it('rejects invalid prices and production times', async () => {
    await expect(as('printer', () => rows(`update public.printing_offers set base_unit = 0 where company_id = public.my_company_id()`))).rejects.toThrow(/check/)
    await expect(as('printer', () => rows(`update public.printing_offers set production_days = 365 where company_id = public.my_company_id()`))).rejects.toThrow(/check/)
  })
  it('sees assigned orders only', async () => {
    const id = await aliceOrdersPoster()
    expect(await as('printer', () => rows(`select id from public.orders where id = $1`, [id]))).toHaveLength(1)
    expect(await as('other', () => rows(`select id from public.orders where id = $1`, [id]))).toHaveLength(0)
    expect(await as('bob', () => rows(`select id from public.orders where id = $1`, [id]))).toHaveLength(0)
  })
})

describe('orders', () => {
  it('prices are computed server-side and orders start unpaid', async () => {
    const id = await aliceOrdersPoster(10)
    const [o] = await rows(`select status, item_subtotal from public.orders where id = $1`, [id])
    // base 1000 × A2 1.6 × matte 1 = 1600; no tiers on this offer → 16000 for 10
    expect(o).toEqual({ status: 'pending_payment', item_subtotal: 16000 })
  })
  it('clients cannot insert or update orders directly', async () => {
    await expect(as('alice', () => rows(`insert into public.orders (number, customer_id, company_id, customer_name, customer_phone, delivery_address, delivery_method, item_subtotal, commission_rate) values ('X', auth.uid(), $1, 'a', '555123456', 'addr', 'pickup', 1, 0.15)`, [DEMO_A]))).rejects.toThrow(/row-level security/)
    const id = await aliceOrdersPoster()
    await as('alice', () => rows(`update public.orders set status = 'paid' where id = $1`, [id]))
    expect((await rows(`select status from public.orders where id = $1`, [id]))[0].status).toBe('pending_payment')
  })
  it('only system or admin can mark an order paid; illegal jumps are refused', async () => {
    const id = await aliceOrdersPoster()
    await expect(as('alice', () => rows(`select public.transition_order($1, 'paid')`, [id]))).rejects.toThrow(/not allowed/)
    await expect(as('printer', () => rows(`select public.transition_order($1, 'in_production')`, [id]))).rejects.toThrow(/not allowed/)
    await as('admin', () => rows(`select public.transition_order($1, 'paid', 'offline bank transfer')`, [id]))
    await expect(as('printer', () => rows(`select public.transition_order($1, 'shipped')`, [id]))).rejects.toThrow(/not allowed/)
    for (const s of ['in_production', 'ready', 'shipped']) await as('printer', () => rows(`select public.transition_order($1, $2)`, [id, s]))
    await as('alice', () => rows(`select public.transition_order($1, 'completed')`, [id]))
    const [o] = await rows(`select status, commission_amount, item_subtotal, commission_rate from public.orders where id = $1`, [id])
    expect(o.status).toBe('completed')
    expect(Number(o.commission_amount)).toBe(Math.round(Number(o.item_subtotal) * Number(o.commission_rate)))
  })
  it('only the customer of a completed order can review it, once', async () => {
    const [done] = await rows(`select id, company_id from public.orders where status = 'completed' limit 1`)
    await expect(as('bob', () => rows(`insert into public.reviews (order_id, company_id, customer_id, rating) values ($1, $2, auth.uid(), 5)`, [done.id, done.company_id]))).rejects.toThrow(/row-level security/)
    await as('alice', () => rows(`insert into public.reviews (order_id, company_id, customer_id, rating) values ($1, $2, auth.uid(), 5)`, [done.id, done.company_id]))
    await expect(as('alice', () => rows(`insert into public.reviews (order_id, company_id, customer_id, rating) values ($1, $2, auth.uid(), 4)`, [done.id, done.company_id]))).rejects.toThrow(/duplicate/)
  })
  it('DB transition table matches shared/orderStatus.ts', async () => {
    const db_ = (await rows(`select from_status, to_status, allowed_roles from public.order_transitions`)).map((r) => `${r.from_status}>${r.to_status}:${[...(r.allowed_roles as string[])].sort()}`).sort()
    const ts = Object.entries(transitions).flatMap(([from, tos]) => Object.entries(tos).map(([to, roles]) => `${from}>${to}:${[...roles!].sort()}`)).sort()
    expect(db_).toEqual(ts)
  })
})

describe('storage and game', () => {
  it('users can only upload into their own folder', async () => {
    await as('bob', () => rows(`insert into storage.objects (bucket_id, name) values ('designs', $1)`, [`${U.bob}/a.png`]))
    await expect(as('bob', () => rows(`insert into storage.objects (bucket_id, name) values ('designs', $1)`, [`${U.alice}/x.png`]))).rejects.toThrow(/row-level security/)
    expect(await as('alice', () => rows(`select name from storage.objects where bucket_id = 'designs'`))).toHaveLength(0)
  })
  it('game progress is owner-only and validated', async () => {
    await as('bob', () => rows(`select public.save_game_level(1, 2, 67)`))
    await as('bob', () => rows(`select public.save_game_level(1, 1, 30)`)) // keeps best
    expect(await as('bob', () => rows(`select stars, best_score, attempts from public.game_progress`))).toEqual([{ stars: 2, best_score: 67, attempts: 2 }])
    expect(await as('alice', () => rows(`select * from public.game_progress`))).toHaveLength(0)
    await expect(as('bob', () => rows(`select public.save_game_level(1, 9, 10)`))).rejects.toThrow(/invalid/)
    await expect(as('bob', () => rows(`insert into public.game_progress (user_id, level, stars, best_score) values ($1, 2, 3, 100)`, [U.alice]))).rejects.toThrow(/row-level security/)
  })
})

describe('security hardening', () => {
  it('clients cannot call the internal pricing function (would expose hidden offers)', async () => {
    await expect(as('anon', () => rows(`select public.compute_unit_price(gen_random_uuid(), '{}'::jsonb, 1)`))).rejects.toThrow(/permission denied/)
    await expect(as('alice', () => rows(`select public.compute_unit_price(gen_random_uuid(), '{}'::jsonb, 1)`))).rejects.toThrow(/permission denied/)
  })
})

describe('game v2 migration', () => {
  it('accepts totals up to 700, rejects more, and lets owners reset only their own progress', async () => {
    await as('bob', () => rows(`insert into public.game_sessions (user_id, total_score) values (auth.uid(), 700)`))
    await expect(as('bob', () => rows(`insert into public.game_sessions (user_id, total_score) values (auth.uid(), 701)`))).rejects.toThrow(/check/)
    await as('alice', () => rows(`select public.save_game_level(2, 3, 100)`))
    await as('bob', () => rows(`delete from public.game_progress`)) // only bob's rows are visible to bob
    expect((await rows(`select count(*)::int as n from public.game_progress where user_id = $1`, [U.alice]))[0].n).toBe(1)
    expect((await rows(`select count(*)::int as n from public.game_progress where user_id = $1`, [U.bob]))[0].n).toBe(0)
  })
})

describe('every public table has RLS', () => {
  it('no table without row level security', async () => {
    const r = await rows(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)
    expect(r).toEqual([])
  })
})
