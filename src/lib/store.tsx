// App data layer with two backends behind one interface:
//  - 'supabase' when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set (src/lib/remote.ts)
//  - 'demo' otherwise: everything lives in this browser's localStorage.
// Screens only use this hook. Every action is async and throws Error with a readable message.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { commission, lineTotal, unitPrice } from '@shared/pricing'
import { canTransition, type Actor, type OrderStatus } from '@shared/orderStatus'
import { demoCompanies, demoOfferings, productBySlug, type CategoryId, type Company, type DeliveryMethod, type L10n, type Offering } from '@/data/catalog'
import { BACKEND, supabase } from './supabase'
import { remoteApi } from './remote'

export type Role = 'customer' | 'company' | 'admin'

export interface Session {
  userId: string
  role: Role
  name: string
  email: string
  /** browsing without an account (academic guest mode); cannot check out */
  guest?: boolean
  companyId?: string
  accountType?: 'personal' | 'business'
}

export interface DesignRef {
  fileName: string
  widthPx: number
  heightPx: number
  /** Supabase designs.id once uploaded */
  designId?: string
}

export interface CartItem {
  id: string
  offeringId: string
  options: Record<string, string>
  qty: number
  design?: DesignRef
}

export interface OrderItem {
  productSlug: string
  offeringId?: string
  options: Record<string, string>
  qty: number
  unit: number
  total: number
  design?: DesignRef
}

export interface OrderEvent {
  status: OrderStatus
  at: string
  actor: Actor
  note?: string
}

export interface Order {
  id: string
  number: string
  companyId: string
  customerId: string
  customerName: string
  items: OrderItem[]
  subtotal: number
  deliveryMethod: DeliveryMethod
  deliveryFee: number
  total: number
  address: string
  status: OrderStatus
  history: OrderEvent[]
  commissionRate: number
  commissionAmount: number | null
  createdAt: string
}

export interface Activity {
  at: string
  actor: string
  action: string
  detail: string
}

interface State {
  session: Session | null
  cart: CartItem[]
  orders: Order[]
  companies: Company[]
  offerings: Offering[]
  commissionRate: number
  inactiveCategories: CategoryId[]
  activity: Activity[]
  orderSeq: number
}

const KEY = 'printy-demo:v2'
const MAX_QTY = 10000

const initial: State = {
  session: null,
  cart: [],
  orders: [],
  companies: demoCompanies,
  offerings: demoOfferings,
  commissionRate: 0.15,
  inactiveCategories: [],
  activity: [],
  orderSeq: 0,
}

function load(): State {
  if (BACKEND === 'supabase') return { ...initial, companies: [], offerings: [] }
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...initial, ...JSON.parse(raw) } : initial
  } catch {
    return initial
  }
}

const uid = () => crypto.randomUUID()

export function priceFor(offering: Offering, options: Record<string, string>, qty: number) {
  const product = productBySlug(offering.productSlug)
  const factors = product?.options.map((g) => g.values.find((v) => v.id === options[g.id])?.factor ?? 1) ?? []
  const input = { baseUnit: offering.baseUnit, factors, qty, tiers: offering.tiers }
  return { unit: unitPrice(input), total: lineTotal(input) }
}

/** Same rules the database enforces (supabase/migrations), so demo mode behaves the same. */
export function validateLine(offering: Offering | undefined, options: Record<string, string>, qty: number): string | null {
  const product = offering && productBySlug(offering.productSlug)
  if (!offering || !product) return 'errors.unavailable'
  if (!Number.isInteger(qty) || qty < product.minQty || qty > MAX_QTY) return 'errors.qty'
  for (const g of product.options) if (!g.values.some((v) => v.id === options[g.id])) return 'errors.option'
  return null
}

export interface CheckoutInput {
  name: string
  phone: string
  address: string
  delivery: Record<string, DeliveryMethod>
}

export class AppError extends Error {}

const api = supabase ? remoteApi(supabase) : null

function useStoreValue() {
  const [state, setState] = useState<State>(load)
  const [ready, setReady] = useState(BACKEND === 'demo')
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    if (BACKEND === 'demo') localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  const update = useCallback((fn: (s: State) => State) => setState(fn), [])

  // ---------------------------------------------------------------- remote sync
  const refresh = useCallback(async (parts: ('catalog' | 'session' | 'orders' | 'cart' | 'activity')[] = ['catalog', 'session', 'orders', 'cart']) => {
    if (!api) return
    const session = parts.includes('session') ? await api.session() : stateRef.current.session
    const [catalog, orders, cart, activity] = await Promise.all([
      parts.includes('catalog') ? api.catalog() : null,
      parts.includes('orders') && session ? api.orders() : null,
      parts.includes('cart') && session ? api.cart() : null,
      parts.includes('activity') && session?.role === 'admin' ? api.activity() : null,
    ])
    setState((s) => ({
      ...s,
      session,
      ...(catalog ?? {}),
      orders: orders ?? (session ? s.orders : []),
      cart: cart ?? (session ? s.cart : []),
      activity: activity ? activity.map((a) => ({ at: a.created_at, actor: a.actor_id ?? 'system', action: a.action, detail: JSON.stringify(a.details) })) : s.activity,
    }))
  }, [])

  useEffect(() => {
    if (!api) return
    refresh().finally(() => setReady(true))
    const sub = api.onAuthChange(() => refresh(['session', 'orders', 'cart']))
    return () => sub.unsubscribe()
  }, [refresh])

  const companyById = useCallback((id: string) => state.companies.find((c) => c.id === id), [state.companies])

  /** Offerings visible to the public: active, not moderated, approved company (PRD AC-2). */
  const publicOfferings = useMemo(
    () => state.offerings.filter((o) => o.active && !o.moderatedOff && companyById(o.companyId)?.status === 'approved'),
    [state.offerings, companyById],
  )

  const log = (action: string, detail: string) =>
    update((s) => ({ ...s, activity: [{ at: new Date().toISOString(), actor: s.session?.name ?? 'system', action, detail }, ...s.activity].slice(0, 100) }))

  // ---------------------------------------------------------------- auth
  const signInDemo = (session: Session) => update((s) => ({ ...s, session }))
  const signIn = async (email: string, password: string) => {
    if (!api) throw new AppError('demo')
    await api.signIn(email, password)
    await refresh()
  }
  const signUp = async (email: string, password: string, meta: { display_name: string; account_type: string; business_name?: string; locale: string }) => {
    if (!api) throw new AppError('demo')
    const r = await api.signUp(email, password, meta)
    await refresh()
    return r
  }
  const signOut = async () => {
    if (api) await api.signOut()
    update((s) => ({ ...s, session: null, cart: api ? [] : s.cart, orders: api ? [] : s.orders }))
  }
  const resetPassword = async (email: string) => {
    if (!api) throw new AppError('demo')
    await api.resetPassword(email)
  }
  const updatePassword = async (password: string) => {
    if (!api) throw new AppError('demo')
    await api.updatePassword(password)
  }

  // ---------------------------------------------------------------- cart
  const addToCart = async (item: Omit<CartItem, 'id'>, file?: File) => {
    const off = stateRef.current.offerings.find((o) => o.id === item.offeringId)
    const err = validateLine(off, item.options, item.qty)
    if (err) throw new AppError(err)
    if (api) {
      if (!stateRef.current.session) throw new AppError('errors.signInToCart')
      let design = item.design
      if (file && design) design = { ...design, designId: await api.uploadDesign(file, design) }
      await api.addCartItem({ ...item, design })
      await refresh(['cart'])
    } else update((s) => ({ ...s, cart: [...s.cart, { ...item, id: uid() }] }))
  }
  const setCartQty = async (id: string, qty: number) => {
    const item = stateRef.current.cart.find((c) => c.id === id)
    const off = stateRef.current.offerings.find((o) => o.id === item?.offeringId)
    if (!item || validateLine(off, item.options, qty)) return
    update((s) => ({ ...s, cart: s.cart.map((c) => (c.id === id ? { ...c, qty } : c)) }))
    if (api) await api.setCartQty(id, qty)
  }
  const removeFromCart = async (id: string) => {
    update((s) => ({ ...s, cart: s.cart.filter((c) => c.id !== id) }))
    if (api) await api.removeCartItem(id)
  }

  // ---------------------------------------------------------------- orders
  /**
   * Splits the cart into one order per company (PRD ORD-02). Orders are created as
   * pending_payment: no payment provider is connected, so payment is never assumed.
   */
  const placeOrders = async (input: CheckoutInput): Promise<number> => {
    const s0 = stateRef.current
    if (!s0.session || s0.session.guest) throw new AppError('errors.signInToOrder')
    if (api) {
      const ids = await api.placeOrder(input, input.delivery)
      await refresh(['orders', 'cart'])
      return ids.length
    }
    const now = new Date().toISOString()
    const byCompany = new Map<string, CartItem[]>()
    for (const item of s0.cart) {
      const off = s0.offerings.find((o) => o.id === item.offeringId)
      if (validateLine(off, item.options, item.qty) || !publicOfferings.some((o) => o.id === off!.id)) throw new AppError('errors.unavailable')
      byCompany.set(off!.companyId, [...(byCompany.get(off!.companyId) ?? []), item])
    }
    if (!byCompany.size) throw new AppError('errors.emptyCart')
    let seq = s0.orderSeq
    const created: Order[] = []
    for (const [companyId, items] of byCompany) {
      const first = s0.offerings.find((o) => o.id === items[0].offeringId)!
      const method = input.delivery[companyId]
      if (!first.delivery.includes(method)) throw new AppError('errors.delivery')
      const orderItems: OrderItem[] = items.map((it) => {
        const off = s0.offerings.find((o) => o.id === it.offeringId)!
        const p = priceFor(off, it.options, it.qty)
        return { productSlug: off.productSlug, offeringId: off.id, options: it.options, qty: it.qty, unit: p.unit, total: p.total, design: it.design }
      })
      const fee = method === 'pickup' ? 0 : first.deliveryFee
      const subtotal = orderItems.reduce((a, i) => a + i.total, 0)
      seq += 1
      created.push({
        id: uid(),
        number: `PR-${new Date().getFullYear()}-${String(seq).padStart(5, '0')}`,
        companyId,
        customerId: s0.session.userId,
        customerName: input.name,
        items: orderItems,
        subtotal,
        deliveryMethod: method,
        deliveryFee: fee,
        total: subtotal + fee,
        address: input.address,
        status: 'pending_payment',
        history: [{ status: 'pending_payment', at: now, actor: 'customer' }],
        commissionRate: s0.commissionRate,
        commissionAmount: null,
        createdAt: now,
      })
    }
    update((s) => ({ ...s, orders: [...created, ...s.orders], cart: [], orderSeq: seq }))
    return created.length
  }

  const transition = async (orderId: string, to: OrderStatus, actor: Actor, note?: string) => {
    if (api) {
      await api.transition(orderId, to, note)
      await refresh(['orders'])
      return
    }
    const order = stateRef.current.orders.find((o) => o.id === orderId)
    if (!order || !canTransition(order.status, to, actor)) throw new AppError('errors.transition')
    update((s) => ({
      ...s,
      orders: s.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: to,
              history: [...o.history, { status: to, at: new Date().toISOString(), actor, note }],
              commissionAmount: to === 'completed' ? commission(o.subtotal, o.commissionRate) : to === 'refunded' || to === 'cancelled' ? 0 : o.commissionAmount,
            }
          : o,
      ),
    }))
    if (actor === 'admin') log('order.transition', `${order.number} → ${to}`)
  }

  /** Copies a past order back into the cart; returns how many lines were still available. */
  const reorder = async (orderId: string): Promise<number> => {
    if (api) {
      const n = await api.reorder(orderId)
      await refresh(['cart'])
      return n
    }
    const order = stateRef.current.orders.find((o) => o.id === orderId)
    if (!order) return 0
    const lines = order.items.filter((i) => i.offeringId && publicOfferings.some((o) => o.id === i.offeringId))
    update((s) => ({ ...s, cart: [...s.cart, ...lines.map((i) => ({ id: uid(), offeringId: i.offeringId!, options: i.options, qty: i.qty, design: i.design }))] }))
    return lines.length
  }

  // ---------------------------------------------------------------- companies
  const applyCompany = async (name: L10n, city: L10n, categories: CategoryId[]): Promise<string> => {
    if (api) {
      const id = await api.registerCompany(name.ka, city.ka, categories)
      await refresh()
      return id
    }
    const id = `app-${uid()}`
    update((s) => ({ ...s, companies: [...s.companies, { id, name, city, categories, status: 'pending' }] }))
    log('company.apply', name.ka)
    return id
  }

  const updateCompany = async (id: string, p: { name: string; city: string; description: string; phone: string }) => {
    if (p.name.trim().length < 2 || p.city.trim().length < 2) throw new AppError('errors.required')
    if (api) {
      await api.updateCompany(id, p)
      return refresh(['catalog'])
    }
    update((s) => ({ ...s, companies: s.companies.map((c) => (c.id === id ? { ...c, name: { ka: p.name, en: p.name }, city: { ka: p.city, en: p.city }, description: p.description, phone: p.phone } : c)) }))
  }

  const validateOffer = (o: Partial<Offering>) => {
    if (o.baseUnit !== undefined && (!Number.isInteger(o.baseUnit) || o.baseUnit < 1 || o.baseUnit > 100_000_000)) throw new AppError('errors.price')
    if (o.productionDays !== undefined && (!Number.isInteger(o.productionDays) || o.productionDays < 1 || o.productionDays > 60)) throw new AppError('errors.days')
    if (o.delivery !== undefined && o.delivery.length === 0) throw new AppError('errors.delivery')
    if (o.deliveryFee !== undefined && (!Number.isInteger(o.deliveryFee) || o.deliveryFee < 0 || o.deliveryFee > 1_000_000)) throw new AppError('errors.price')
  }

  const updateOffering = async (id: string, patch: Partial<Pick<Offering, 'active' | 'baseUnit' | 'productionDays' | 'delivery' | 'deliveryFee'>>) => {
    validateOffer(patch)
    if (api) {
      await api.updateOffering(id, patch)
      return refresh(['catalog'])
    }
    update((s) => ({ ...s, offerings: s.offerings.map((o) => (o.id === id ? { ...o, ...patch } : o)) }))
  }

  const createOffering = async (o: Omit<Offering, 'id' | 'active' | 'moderatedOff'>) => {
    validateOffer(o)
    if (stateRef.current.offerings.some((x) => x.companyId === o.companyId && x.productSlug === o.productSlug)) throw new AppError('errors.duplicateOffer')
    if (api) {
      await api.createOffering(o)
      return refresh(['catalog'])
    }
    update((s) => ({ ...s, offerings: [...s.offerings, { ...o, id: `${o.companyId}:${o.productSlug}`, active: true }] }))
  }

  // ---------------------------------------------------------------- admin
  const setCompanyStatus = async (id: string, status: Company['status']) => {
    if (api) {
      await api.setCompanyStatus(id, status)
      return refresh(['catalog', 'activity'])
    }
    const c = stateRef.current.companies.find((x) => x.id === id)
    update((s) => ({ ...s, companies: s.companies.map((x) => (x.id === id ? { ...x, status } : x)) }))
    log('company.status', `${c?.name.ka} → ${status}`)
  }

  const setCommissionRate = async (rate: number) => {
    if (rate < 0.15 || rate > 0.18) throw new AppError('errors.rate')
    if (api) {
      await api.setCommission(rate)
      return refresh(['catalog', 'activity'])
    }
    update((s) => ({ ...s, commissionRate: rate }))
    log('commission.set', `${Math.round(rate * 100)}%`)
  }

  const moderateOffering = async (id: string, off: boolean) => {
    if (api) {
      await api.updateOffering(id, { moderatedOff: off })
      return refresh(['catalog'])
    }
    update((s) => ({ ...s, offerings: s.offerings.map((o) => (o.id === id ? { ...o, moderatedOff: off } : o)) }))
    log('listing.moderate', `${id} → ${off ? 'off' : 'on'}`)
  }

  const setCategoryActive = async (id: CategoryId, active: boolean) => {
    if (api) {
      await api.setCategoryActive(id, active)
      return refresh(['catalog'])
    }
    update((s) => ({ ...s, inactiveCategories: active ? s.inactiveCategories.filter((c) => c !== id) : [...new Set([...s.inactiveCategories, id])] }))
    log('category.active', `${id} → ${active}`)
  }

  const resetDemo = () => setState({ ...initial, session: stateRef.current.session })
  const designUrl = (designId: string) => (api ? api.designUrl(designId) : Promise.resolve(null))

  return {
    ...state,
    ready,
    backend: BACKEND,
    companyById,
    publicOfferings,
    signInDemo,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    addToCart,
    setCartQty,
    removeFromCart,
    placeOrders,
    transition,
    reorder,
    applyCompany,
    updateCompany,
    updateOffering,
    createOffering,
    setCompanyStatus,
    setCommissionRate,
    moderateOffering,
    setCategoryActive,
    resetDemo,
    designUrl,
    refresh,
  }
}

type Store = ReturnType<typeof useStoreValue>
const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue()
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore outside StoreProvider')
  return ctx
}

/** Runs an async action with loading + translated error state for buttons and forms. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true)
    setError(null)
    try {
      return await fn()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return undefined
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, setError }
}
