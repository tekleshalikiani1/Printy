// Supabase implementation of the data operations. Every write goes through RLS or a
// SECURITY DEFINER RPC defined in supabase/migrations; nothing here is trusted for prices,
// roles or order status. Not exercised against a live project yet (see SETUP.md).
import type { SupabaseClient } from '@supabase/supabase-js'
import type { OrderStatus } from '@shared/orderStatus'
import type { CategoryId, Company, DeliveryMethod, Offering } from '@/data/catalog'
import type { CartItem, Order, Role, Session } from './store'

type Row = Record<string, any>

function check<T>(res: { data?: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message)
  return res.data as NonNullable<T>
}

const toCompany = (r: Row): Company => ({
  id: r.id,
  name: { ka: r.name, en: r.name_en ?? r.name },
  city: { ka: r.city, en: r.city },
  status: r.status,
  categories: r.categories ?? [],
  description: r.description ?? '',
  phone: r.contact_phone ?? '',
  isDemo: r.is_demo,
})

const toOffering = (r: Row): Offering => ({
  id: r.id,
  companyId: r.company_id,
  productSlug: r.product_slug,
  baseUnit: Number(r.base_unit),
  productionDays: r.production_days,
  delivery: r.delivery,
  deliveryFee: Number(r.delivery_fee),
  tiers: r.tiers ?? [],
  active: r.is_active,
  moderatedOff: r.moderated_off,
})

const toOrder = (r: Row): Order => ({
  id: r.id,
  number: r.number,
  companyId: r.company_id,
  customerId: r.customer_id,
  customerName: r.customer_name,
  items: (r.order_items ?? []).map((i: Row) => ({
    productSlug: i.product_slug,
    offeringId: i.offer_id ?? undefined,
    options: i.options,
    qty: i.qty,
    unit: Number(i.unit_price),
    total: Number(i.line_total),
    design: i.design_id ? { fileName: i.design_id, widthPx: 0, heightPx: 0, designId: i.design_id } : undefined,
  })),
  subtotal: Number(r.item_subtotal),
  deliveryMethod: r.delivery_method,
  deliveryFee: Number(r.delivery_fee),
  total: Number(r.total),
  address: r.delivery_address,
  status: r.status,
  history: [...(r.order_status_history ?? [])]
    .sort((a: Row, b: Row) => a.id - b.id)
    .map((h: Row) => ({ status: h.to_status, at: h.created_at, actor: h.actor_role, note: h.note ?? undefined })),
  commissionRate: Number(r.commission_rate),
  commissionAmount: r.commission_amount === null ? null : Number(r.commission_amount),
  createdAt: r.created_at,
})

export function remoteApi(sb: SupabaseClient) {
  return {
    // ------------------------------------------------------------ auth
    async session(): Promise<Session | null> {
      const { data } = await sb.auth.getSession()
      const user = data.session?.user
      if (!user) return null
      const profile = check(await sb.from('profiles').select('*').eq('id', user.id).single()) as Row
      const company = profile.role === 'company' ? ((check(await sb.from('printing_companies').select('id').eq('owner_id', user.id).maybeSingle()) as Row | null)?.id ?? undefined) : undefined
      return { userId: user.id, role: profile.role as Role, name: profile.display_name || user.email!.split('@')[0], email: user.email!, companyId: company, accountType: profile.account_type }
    },
    onAuthChange(cb: () => void) {
      return sb.auth.onAuthStateChange(() => cb()).data.subscription
    },
    async signIn(email: string, password: string) {
      const { error } = await sb.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message)
    },
    async signUp(email: string, password: string, meta: { display_name: string; account_type: string; business_name?: string; locale: string }) {
      const res = check(await sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: `${location.origin}/login` } }))
      return { needsConfirmation: !res.session }
    },
    async signOut() {
      check(await sb.auth.signOut())
    },
    async resetPassword(email: string) {
      check(await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` }))
    },
    async updatePassword(password: string) {
      const { error } = await sb.auth.updateUser({ password })
      if (error) throw new Error(error.message)
    },
    async registerCompany(name: string, city: string, categories: CategoryId[]) {
      return check(await sb.rpc('register_company', { p_name: name, p_city: city, p_categories: categories })) as string
    },

    // ------------------------------------------------------------ catalog
    async catalog() {
      const [companies, offers, settings, cats] = await Promise.all([
        sb.from('printing_companies').select('*'),
        sb.from('printing_offers').select('*'),
        sb.from('platform_settings').select('default_commission_rate').single(),
        sb.from('product_categories').select('id, is_active'),
      ])
      return {
        companies: (check(companies) as Row[]).map(toCompany),
        offerings: (check(offers) as Row[]).map(toOffering),
        commissionRate: Number((check(settings) as Row).default_commission_rate),
        inactiveCategories: (check(cats) as Row[]).filter((c) => !c.is_active).map((c) => c.id as CategoryId),
      }
    },
    async orders(): Promise<Order[]> {
      const data = check(await sb.from('orders').select('*, order_items(*), order_status_history(*)').order('created_at', { ascending: false })) as Row[]
      return data.map(toOrder)
    },

    // ------------------------------------------------------------ cart
    async cartId(): Promise<string> {
      const { data: u } = await sb.auth.getUser()
      const row = check(await sb.from('carts').upsert({ user_id: u.user!.id }, { onConflict: 'user_id' }).select('id').single()) as Row
      return row.id
    },
    async cart(): Promise<CartItem[]> {
      const data = check(await sb.from('cart_items').select('*, designs(file_name, width_px, height_px)').order('created_at')) as Row[]
      return data.map((r) => ({
        id: r.id,
        offeringId: r.offer_id,
        options: r.options,
        qty: r.qty,
        design: r.design_id ? { fileName: r.designs?.file_name ?? '', widthPx: r.designs?.width_px ?? 0, heightPx: r.designs?.height_px ?? 0, designId: r.design_id } : undefined,
      }))
    },
    async addCartItem(item: Omit<CartItem, 'id'>) {
      const cart_id = await this.cartId()
      check(await sb.from('cart_items').insert({ cart_id, offer_id: item.offeringId, options: item.options, qty: item.qty, design_id: item.design?.designId ?? null }))
    },
    async setCartQty(id: string, qty: number) {
      check(await sb.from('cart_items').update({ qty }).eq('id', id))
    },
    async removeCartItem(id: string) {
      check(await sb.from('cart_items').delete().eq('id', id))
    },

    // ------------------------------------------------------------ designs (Storage)
    async uploadDesign(file: File, dims: { widthPx: number; heightPx: number }) {
      const { data: u } = await sb.auth.getUser()
      const ext = (file.name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
      const path = `${u.user!.id}/${crypto.randomUUID()}.${ext}`
      check(await sb.storage.from('designs').upload(path, file, { contentType: file.type, upsert: false }))
      const row = check(
        await sb
          .from('designs')
          .insert({ user_id: u.user!.id, storage_path: path, file_name: file.name.slice(0, 255), mime_type: file.type, size_bytes: file.size, width_px: dims.widthPx || null, height_px: dims.heightPx || null })
          .select('id')
          .single(),
      ) as Row
      return row.id as string
    },
    async designUrl(designId: string) {
      const d = check(await sb.from('designs').select('storage_path').eq('id', designId).single()) as Row
      return check(await sb.storage.from('designs').createSignedUrl(d.storage_path, 600)).signedUrl
    },

    // ------------------------------------------------------------ orders
    async placeOrder(contact: { name: string; phone: string; address: string }, delivery: Record<string, DeliveryMethod>) {
      return check(await sb.rpc('place_order', { p_name: contact.name, p_phone: contact.phone, p_address: contact.address, p_delivery: delivery })) as string[]
    },
    async transition(orderId: string, to: OrderStatus, note?: string) {
      check(await sb.rpc('transition_order', { p_order: orderId, p_to: to, p_note: note ?? null }))
    },
    async reorder(orderId: string) {
      return check(await sb.rpc('reorder', { p_order: orderId })) as number
    },

    // ------------------------------------------------------------ company + admin
    async updateOffering(id: string, patch: Partial<Offering>) {
      const row: Row = {}
      if (patch.active !== undefined) row.is_active = patch.active
      if (patch.baseUnit !== undefined) row.base_unit = patch.baseUnit
      if (patch.productionDays !== undefined) row.production_days = patch.productionDays
      if (patch.delivery !== undefined) row.delivery = patch.delivery
      if (patch.deliveryFee !== undefined) row.delivery_fee = patch.deliveryFee
      if (patch.moderatedOff !== undefined) row.moderated_off = patch.moderatedOff
      check(await sb.from('printing_offers').update(row).eq('id', id))
    },
    async createOffering(o: Omit<Offering, 'id' | 'active' | 'moderatedOff'>) {
      check(await sb.from('printing_offers').insert({ company_id: o.companyId, product_slug: o.productSlug, base_unit: o.baseUnit, production_days: o.productionDays, delivery: o.delivery, delivery_fee: o.deliveryFee, tiers: o.tiers }))
    },
    async updateCompany(id: string, p: { name: string; city: string; description: string; phone: string }) {
      check(await sb.from('printing_companies').update({ name: p.name, city: p.city, description: p.description, contact_phone: p.phone }).eq('id', id))
    },
    async setCompanyStatus(id: string, status: Company['status']) {
      check(await sb.rpc('admin_set_company_status', { p_company: id, p_status: status }))
    },
    async setCommission(rate: number) {
      check(await sb.rpc('set_commission', { p_rate: rate }))
    },
    async setCategoryActive(id: CategoryId, active: boolean) {
      check(await sb.from('product_categories').update({ is_active: active }).eq('id', id))
    },
    async activity() {
      return check(await sb.from('audit_log').select('*').order('created_at', { ascending: false }).limit(50)) as Row[]
    },
  }
}

export type RemoteApi = ReturnType<typeof remoteApi>
