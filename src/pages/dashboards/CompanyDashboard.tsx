import { useState, type FormEvent } from 'react'
import { Clock, Plus } from 'lucide-react'
import { closedStatuses, nextStatuses, type OrderStatus } from '@shared/orderStatus'
import { commission } from '@shared/pricing'
import { products, productBySlug, type DeliveryMethod } from '@/data/catalog'
import { useAction, useStore, type Order } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Badge, Button, EmptyState, ErrorNotice, Field, Input, Notice, PageLoading, Select, Spinner, StatusBadge, Tabs, cx } from '@/components/ui'
import { DashboardShell, OrderItems, Timeline } from './shared'

type Tab = 'inbox' | 'offerings' | 'earnings' | 'profile'
type Filter = 'all' | 'new' | 'active' | 'done'
const METHODS: DeliveryMethod[] = ['pickup', 'company_delivery', 'courier']
const STD_TIERS = [
  { minQty: 10, discountBps: 500 },
  { minQty: 50, discountBps: 1000 },
  { minQty: 100, discountBps: 1500 },
]
const toTetri = (gel: string) => Math.round(Number(gel) * 100)

function MethodPicker({ value, onChange, name }: { value: DeliveryMethod[]; onChange: (v: DeliveryMethod[]) => void; name: string }) {
  const { t } = useT()
  return (
    <fieldset>
      <legend className="mb-1 text-[12.5px] text-ink-2">{t('flow.deliveryMethods')}</legend>
      <div className="flex flex-wrap gap-1.5">
        {METHODS.map((m) => {
          const on = value.includes(m)
          return (
            <label key={m} className="cursor-pointer">
              <input type="checkbox" name={name} className="peer sr-only" checked={on} onChange={() => onChange(on ? value.filter((x) => x !== m) : [...value, m])} />
              <span className={cx('inline-flex h-8 items-center rounded-full px-3 text-[13px] ring-1 ring-inset transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-primary', on ? 'bg-ink text-white ring-ink' : 'bg-surface text-ink-2 ring-line')}>{t(`delivery.${m}`)}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

const numInput = 'h-10 rounded-lg bg-bg px-3 tabular-nums ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary'

function OfferingRow({ id }: { id: string }) {
  const { t, pick } = useT()
  const { offerings, updateOffering } = useStore()
  const o = offerings.find((x) => x.id === id)!
  const product = productBySlug(o.productSlug)!
  const [price, setPrice] = useState(String(o.baseUnit / 100))
  const [days, setDays] = useState(String(o.productionDays))
  const [fee, setFee] = useState(String(o.deliveryFee / 100))
  const [methods, setMethods] = useState<DeliveryMethod[]>(o.delivery)
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  const dirty = toTetri(price) !== o.baseUnit || Number(days) !== o.productionDays || toTetri(fee) !== o.deliveryFee || methods.join() !== o.delivery.join()

  const save = () =>
    run(async () => {
      await updateOffering(o.id, { baseUnit: toTetri(price), productionDays: Number(days), deliveryFee: toTetri(fee), delivery: METHODS.filter((m) => methods.includes(m)) })
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
    })

  return (
    <li className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-14 place-items-center rounded-xl bg-sand">
          <ProductArt kind={product.art} className="size-12" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{pick(product.name)}</p>
          {o.moderatedOff ? (
            <Badge tone="danger">{t('flow.moderatedOff')}</Badge>
          ) : (
            <label className="mt-1 inline-flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="peer sr-only" checked={o.active} onChange={(e) => run(() => updateOffering(o.id, { active: e.target.checked }))} />
              <span className="relative h-5 w-9 rounded-full bg-sand-2 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-success peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" aria-hidden />
              <span className={o.active ? 'text-success' : 'text-ink-2'}>{o.active ? t('companyDash.active') : t('companyDash.paused')}</span>
            </label>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-[auto_auto_auto_1fr_auto] sm:items-end">
        <label className="text-sm">
          <span className="mb-1 block text-[12.5px] text-ink-2">{t('companyDash.basePrice')}</span>
          <input type="number" min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={cx(numInput, 'w-28')} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-[12.5px] text-ink-2">{t('common.productionTime')}</span>
          <input type="number" min="1" max="60" step="1" value={days} onChange={(e) => setDays(e.target.value)} className={cx(numInput, 'w-24')} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-[12.5px] text-ink-2">{t('flow.deliveryFee')}</span>
          <input type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} className={cx(numInput, 'w-28')} />
        </label>
        <div className="col-span-2 sm:col-span-1">
          <MethodPicker value={methods} onChange={setMethods} name={`m-${o.id}`} />
        </div>
        <Button size="sm" variant={dirty ? 'primary' : 'secondary'} disabled={!dirty || busy} className="col-span-2 sm:col-span-1" onClick={save}>
          {busy && <Spinner />}
          {saved ? t('common.saved') : t('common.save')}
        </Button>
      </div>
      <ErrorNotice error={error} />
    </li>
  )
}

function AddOffering({ companyId }: { companyId: string }) {
  const { t, pick } = useT()
  const { offerings, createOffering } = useStore()
  const free = products.filter((p) => !offerings.some((o) => o.companyId === companyId && o.productSlug === p.slug))
  const [slug, setSlug] = useState(free[0]?.slug ?? '')
  const [price, setPrice] = useState('')
  const [days, setDays] = useState('3')
  const [fee, setFee] = useState('0')
  const [methods, setMethods] = useState<DeliveryMethod[]>(['pickup'])
  const { busy, error, run } = useAction()

  if (!free.length) return <p className="text-sm text-ink-2">{t('flow.allOffered')}</p>
  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      await createOffering({ companyId, productSlug: slug || free[0].slug, baseUnit: toTetri(price), productionDays: Number(days), deliveryFee: toTetri(fee), delivery: METHODS.filter((m) => methods.includes(m)), tiers: STD_TIERS })
      setPrice('')
      setSlug('')
    })
  }
  return (
    <form onSubmit={submit} noValidate className="rounded-2xl border border-dashed border-line p-5">
      <h3 className="flex items-center gap-2 font-semibold">
        <Plus className="size-4" aria-hidden /> {t('flow.addOffer')}
      </h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t('flow.product')}>
          {(p) => (
            <Select {...p} value={slug || free[0].slug} onChange={(e) => setSlug(e.target.value)}>
              {free.map((pr) => (
                <option key={pr.slug} value={pr.slug}>{pick(pr.name)}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('companyDash.basePrice')}>{(p) => <Input {...p} type="number" min="0.01" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />}</Field>
        <Field label={t('common.productionTime')}>{(p) => <Input {...p} type="number" min="1" max="60" value={days} onChange={(e) => setDays(e.target.value)} />}</Field>
        <Field label={t('flow.deliveryFee')}>{(p) => <Input {...p} type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} />}</Field>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <MethodPicker value={methods} onChange={setMethods} name="new-methods" />
        <Button type="submit" disabled={busy}>
          {busy && <Spinner />}
          {t('flow.create')}
        </Button>
      </div>
      <p className="mt-3 text-[13px] text-ink-2">{t('flow.tiersNote')}</p>
      <div className="mt-3">
        <ErrorNotice error={error} />
      </div>
    </form>
  )
}

function ProfileForm({ companyId }: { companyId: string }) {
  const { t, pick } = useT()
  const { companyById, updateCompany } = useStore()
  const c = companyById(companyId)!
  const [f, setF] = useState({ name: pick(c.name), city: pick(c.city), description: c.description ?? '', phone: c.phone ?? '' })
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }))
  return (
    <form
      noValidate
      className="grid max-w-2xl gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        run(async () => {
          await updateCompany(companyId, f)
          setSaved(true)
        })
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t('flow.companyName')}>{(p) => <Input {...p} maxLength={120} value={f.name} onChange={set('name')} />}</Field>
        <Field label={t('common.city')}>{(p) => <Input {...p} maxLength={80} value={f.city} onChange={set('city')} />}</Field>
      </div>
      <Field label={t('flow.phone')}>{(p) => <Input {...p} type="tel" maxLength={32} value={f.phone} onChange={set('phone')} />}</Field>
      <Field label={t('flow.description')}>
        {(p) => <textarea {...p} rows={4} maxLength={2000} value={f.description} onChange={set('description')} className="w-full rounded-xl bg-surface px-3.5 py-3 text-[15px] ring-1 ring-inset ring-line focus:outline-none focus:ring-2 focus:ring-primary" />}
      </Field>
      <ErrorNotice error={error} />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy && <Spinner />}
          {t('common.save')}
        </Button>
        {saved && <span className="text-sm text-success" role="status">{t('common.saved')}</span>}
      </div>
    </form>
  )
}

export default function CompanyDashboard() {
  const { t, pick, money, date } = useT()
  const { session, orders, offerings, companyById, transition, ready } = useStore()
  const company = companyById(session!.companyId ?? '')
  const [tab, setTab] = useState<Tab>('inbox')
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const { busy, error, run } = useAction()

  if (!ready) return <PageLoading />
  if (!company) return <DashboardShell title={t('companyDash.title')}><EmptyState title={t('notFound.title')} /></DashboardShell>

  const mine = orders.filter((o) => o.companyId === company.id)
  const myOfferings = offerings.filter((o) => o.companyId === company.id)
  const match = (o: Order) =>
    filter === 'all' || (filter === 'new' && o.status === 'paid') || (filter === 'done' && closedStatuses.includes(o.status)) || (filter === 'active' && !closedStatuses.includes(o.status) && o.status !== 'paid')
  const completed = mine.filter((o) => o.status === 'completed')
  const feeOf = (o: Order) => o.commissionAmount ?? commission(o.subtotal, o.commissionRate)
  const gross = completed.reduce((a, o) => a + o.subtotal, 0)
  const fees = completed.reduce((a, o) => a + feeOf(o), 0)

  const label: Partial<Record<OrderStatus, string>> = {
    in_production: t('companyDash.accept'),
    refunded: t('companyDash.reject'),
    ready: t('companyDash.toReady'),
    shipped: t('companyDash.toShipped'),
    delivered: t('companyDash.toDelivered'),
  }

  return (
    <DashboardShell
      title={pick(company.name)}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          {t('companyDash.title')} · {pick(company.city)}
          <Badge tone={company.status === 'approved' ? 'success' : company.status === 'pending' ? 'warning' : 'danger'}>{t(`companyStatus.${company.status}`)}</Badge>
        </span>
      }
    >
      {company.status === 'pending' && (
        <div className="mb-8">
          <Notice tone="warning">
            <strong className="font-semibold">{t('companyDash.pendingTitle')}.</strong> {t('companyDash.pendingLead')} {t('companyDash.pendingDemo')}
          </Notice>
        </div>
      )}

      <Tabs
        label={t('companyDash.title')}
        value={tab}
        onChange={setTab}
        items={[
          { value: 'inbox', label: t('companyDash.inbox'), count: mine.filter((o) => o.status === 'paid').length },
          { value: 'offerings', label: t('companyDash.offerings'), count: myOfferings.length },
          { value: 'earnings', label: t('companyDash.earnings') },
          { value: 'profile', label: t('flow.profile') },
        ]}
      />

      <div className="pt-6" role="tabpanel">
        {tab === 'inbox' && (
          <>
            <div className="mb-5 flex flex-wrap gap-2">
              {(['all', 'new', 'active', 'done'] as const).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={cx('h-9 rounded-full px-4 text-sm ring-1 ring-inset transition-colors', filter === f ? 'bg-ink text-white ring-ink' : 'bg-surface text-ink-2 ring-line hover:text-ink')}>
                  {t(`companyDash.filter${f[0].toUpperCase()}${f.slice(1)}`)}
                </button>
              ))}
            </div>
            <div className="mb-4">
              <ErrorNotice error={error} />
            </div>
            {mine.filter(match).length === 0 ? (
              <EmptyState title={t('companyDash.noOrders')} lead={t('companyDash.noOrdersLead')} />
            ) : (
              <ul className="flex flex-col gap-3">
                {mine.filter(match).map((o) => {
                  const acts = nextStatuses(o.status, 'company')
                  const open = openId === o.id
                  return (
                    <li key={o.id} className="rounded-2xl bg-surface ring-1 ring-line">
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5">
                        <button type="button" onClick={() => setOpenId(open ? null : o.id)} aria-expanded={open} className="min-w-0 flex-1 text-left">
                          <span className="flex flex-wrap items-center gap-3">
                            <span className="font-semibold tabular-nums">{o.number}</span>
                            <StatusBadge status={o.status} />
                          </span>
                          <span className="mt-1 block truncate text-sm text-ink-2">
                            {o.customerName} · {o.items.map((i) => `${pick(productBySlug(i.productSlug)!.name)} × ${i.qty}`).join(', ')}
                          </span>
                          {o.status === 'pending_payment' && <span className="mt-1 block text-[13px] text-warning">{t('flow.paymentPendingCompany')}</span>}
                        </button>
                        <p className="font-semibold tabular-nums">{money(o.total)}</p>
                        {acts.length > 0 && (
                          <div className="flex gap-2">
                            {acts.map((s) => (
                              <Button key={s} size="sm" disabled={busy} variant={s === 'refunded' ? 'secondary' : 'primary'} onClick={() => run(() => transition(o.id, s, 'company'))}>
                                {label[s] ?? t(`status.${s}`)}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                      {open && (
                        <div className="grid gap-8 border-t border-line p-5 md:grid-cols-[1fr_260px]">
                          <div>
                            <OrderItems order={o} />
                            <p className="mt-3 text-sm text-ink-2">
                              {t(`delivery.${o.deliveryMethod}`)} · {o.address}
                            </p>
                          </div>
                          <Timeline order={o} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}

        {tab === 'offerings' && (
          <div className="flex flex-col gap-6">
            {myOfferings.length === 0 ? (
              <EmptyState title={t('companyDash.noOfferings')} />
            ) : (
              <ul className="divide-y divide-line rounded-2xl bg-surface ring-1 ring-line">
                {myOfferings.map((o) => (
                  <OfferingRow key={o.id} id={o.id} />
                ))}
              </ul>
            )}
            <AddOffering companyId={company.id} />
          </div>
        )}

        {tab === 'earnings' && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
            <div>
              <dl className="divide-y divide-line rounded-2xl bg-surface ring-1 ring-line">
                {[
                  [t('companyDash.completedCount'), String(completed.length)],
                  [t('companyDash.gross'), money(gross)],
                  [t('companyDash.commission'), `− ${money(fees)}`],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between px-5 py-4">
                    <dt className="text-ink-2">{k}</dt>
                    <dd className="tabular-nums">{v}</dd>
                  </div>
                ))}
                <div className="flex items-center justify-between px-5 py-5">
                  <dt className="font-semibold">{t('companyDash.net')}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{money(gross - fees)}</dd>
                </div>
              </dl>
              <p className="mt-4 flex gap-2 text-sm text-ink-2">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t('companyDash.earningsNote')}
              </p>
            </div>
            <section aria-labelledby="bd-title" className="min-w-0">
              <h2 id="bd-title" className="mb-3 text-lg">{t('flow.breakdown')}</h2>
              {completed.length === 0 ? (
                <EmptyState title={t('companyDash.noOrders')} />
              ) : (
                <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
                  <table className="w-full min-w-[520px] bg-surface text-left text-sm">
                    <thead className="bg-sand text-[12.5px] text-ink-2">
                      <tr>
                        <th scope="col" className="px-4 py-2.5 font-medium">{t('flow.order')}</th>
                        <th scope="col" className="px-4 py-2.5 text-right font-medium">{t('common.subtotal')}</th>
                        <th scope="col" className="px-4 py-2.5 text-right font-medium">{t('flow.rate')}</th>
                        <th scope="col" className="px-4 py-2.5 text-right font-medium">{t('companyDash.commission')}</th>
                        <th scope="col" className="px-4 py-2.5 text-right font-medium">{t('companyDash.net')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line tabular-nums">
                      {completed.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3"><span className="font-medium">{o.number}</span><span className="block text-[12.5px] text-ink-2">{date(o.createdAt)}</span></td>
                          <td className="px-4 py-3 text-right">{money(o.subtotal)}</td>
                          <td className="px-4 py-3 text-right">{Math.round(o.commissionRate * 100)}%</td>
                          <td className="px-4 py-3 text-right">− {money(feeOf(o))}</td>
                          <td className="px-4 py-3 text-right font-semibold">{money(o.subtotal - feeOf(o))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'profile' && <ProfileForm companyId={company.id} />}
      </div>
    </DashboardShell>
  )
}
