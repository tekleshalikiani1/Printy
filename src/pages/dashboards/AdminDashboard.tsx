import { useState } from 'react'
import { closedStatuses, nextStatuses, type OrderStatus } from '@shared/orderStatus'
import { categories, categoryById, productBySlug } from '@/data/catalog'
import { useAction, useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { Badge, Button, EmptyState, ErrorNotice, PageLoading, StatusBadge, Tabs } from '@/components/ui'
import { DashboardShell } from './shared'

type Tab = 'companies' | 'orders' | 'catalog' | 'settings' | 'activity'

const th = 'px-5 py-3 font-medium'
const td = 'px-5 py-4'

export default function AdminDashboard() {
  const { t, pick, money, date } = useT()
  const store = useStore()
  const { companies, orders, offerings, companyById, setCompanyStatus, commissionRate, setCommissionRate, resetDemo, transition, inactiveCategories, setCategoryActive, moderateOffering, activity, backend, ready } = store
  const [tab, setTab] = useState<Tab>('companies')
  const [pct, setPct] = useState(Math.round(commissionRate * 100))
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()

  if (!ready) return <PageLoading />

  const pending = companies.filter((c) => c.status === 'pending')
  const active = orders.filter((o) => !closedStatuses.includes(o.status))
  const done = orders.filter((o) => o.status === 'completed')
  const gmv = done.reduce((a, o) => a + o.subtotal, 0)
  const earned = done.reduce((a, o) => a + (o.commissionAmount ?? 0), 0)
  const facts: [string, string][] = [
    [t('admin.pendingApps'), String(pending.length)],
    [t('admin.activeOrders'), String(active.length)],
    [t('admin.gmv'), money(gmv)],
    [t('admin.earned'), money(earned)],
  ]
  const adminLabel: Partial<Record<OrderStatus, string>> = {
    paid: t('flow.recordPayment'),
    cancelled: t('account.cancelOrder'),
    completed: t('flow.resolveComplete'),
    refunded: t('flow.resolveRefund'),
  }

  return (
    <DashboardShell title={t('admin.title')} subtitle={backend === 'demo' ? t('common.demoNotice') : undefined}>
      <dl className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
        {facts.map(([k, v], i) => (
          <div key={k} className={`px-1 py-5 sm:px-5 ${i % 2 ? 'border-l border-line' : ''} ${i === 2 ? 'lg:border-l' : ''} ${i > 1 ? 'border-t border-line lg:border-t-0' : ''}`}>
            <dt className="text-[13px] text-ink-2">{k}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10">
        <Tabs
          label={t('admin.title')}
          value={tab}
          onChange={(v) => {
            setTab(v)
            if (v === 'activity') store.refresh(['activity']).catch(() => undefined)
          }}
          items={[
            { value: 'companies', label: t('admin.companies'), count: pending.length || undefined },
            { value: 'orders', label: t('admin.orders'), count: orders.length },
            { value: 'catalog', label: `${t('flow.categories')} · ${t('flow.listings')}` },
            { value: 'settings', label: t('admin.settings') },
            { value: 'activity', label: t('flow.activity') },
          ]}
        />
      </div>

      <div className="pt-6" role="tabpanel">
        <div className="mb-4">
          <ErrorNotice error={error} />
        </div>

        {tab === 'companies' && (
          <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
            <table className="w-full min-w-[640px] bg-surface text-left text-[15px]">
              <thead className="bg-sand text-[13px] text-ink-2">
                <tr>
                  <th scope="col" className={th}>{t('admin.company')}</th>
                  <th scope="col" className={th}>{t('auth.companyCategories')}</th>
                  <th scope="col" className={th}>{t('common.status')}</th>
                  <th scope="col" className={`${th} text-right`}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...companies].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending')).map((c) => (
                  <tr key={c.id}>
                    <td className={td}>
                      <p className="font-semibold">{pick(c.name)} {c.isDemo && <Badge className="ml-1 !text-[11px] uppercase">{t('common.demo')}</Badge>}</p>
                      <p className="text-sm text-ink-2">{pick(c.city)}</p>
                    </td>
                    <td className={`${td} max-w-[280px] text-sm text-ink-2`}>{c.categories.map((id) => (categoryById(id) ? pick(categoryById(id)!.name) : id)).join(', ')}</td>
                    <td className={td}>
                      <Badge tone={c.status === 'approved' ? 'success' : c.status === 'pending' ? 'warning' : 'danger'}>{t(`companyStatus.${c.status}`)}</Badge>
                    </td>
                    <td className={td}>
                      <div className="flex justify-end gap-2">
                        {c.status === 'pending' && (
                          <>
                            <Button size="sm" disabled={busy} onClick={() => run(() => setCompanyStatus(c.id, 'approved'))}>{t('admin.approve')}</Button>
                            <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => setCompanyStatus(c.id, 'rejected'))}>{t('admin.rejectBtn')}</Button>
                          </>
                        )}
                        {c.status === 'approved' && <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => setCompanyStatus(c.id, 'suspended'))}>{t('admin.suspend')}</Button>}
                        {(c.status === 'suspended' || c.status === 'rejected') && <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => setCompanyStatus(c.id, 'approved'))}>{t('admin.reinstate')}</Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'orders' &&
          (orders.length === 0 ? (
            <EmptyState title={t('admin.noOrders')} />
          ) : (
            <>
              <p className="mb-3 text-sm text-ink-2">{t('flow.recordPaymentHint')}</p>
              <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
                <table className="w-full min-w-[860px] bg-surface text-left text-[15px]">
                  <thead className="bg-sand text-[13px] text-ink-2">
                    <tr>
                      <th scope="col" className={th}>#</th>
                      <th scope="col" className={th}>{t('companyDash.customer')}</th>
                      <th scope="col" className={th}>{t('admin.company')}</th>
                      <th scope="col" className={th}>{t('common.status')}</th>
                      <th scope="col" className={`${th} text-right`}>{t('common.total')}</th>
                      <th scope="col" className={`${th} text-right`}>{t('companyDash.commission')}</th>
                      <th scope="col" className={`${th} text-right`}>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className={td}>
                          <p className="font-semibold tabular-nums">{o.number}</p>
                          <p className="text-[13px] text-ink-2">{date(o.createdAt)}</p>
                        </td>
                        <td className={`${td} text-sm`}>{o.customerName}</td>
                        <td className={`${td} text-sm`}>{pick(companyById(o.companyId)?.name ?? { ka: '—', en: '—' })}</td>
                        <td className={td}><StatusBadge status={o.status} /></td>
                        <td className={`${td} text-right tabular-nums`}>{money(o.total)}</td>
                        <td className={`${td} text-right text-sm tabular-nums text-ink-2`}>{o.commissionAmount !== null ? money(o.commissionAmount) : `${Math.round(o.commissionRate * 100)}%`}</td>
                        <td className={td}>
                          <div className="flex justify-end gap-2">
                            {nextStatuses(o.status, 'admin').map((s) => (
                              <Button key={s} size="sm" variant={s === 'paid' || s === 'completed' ? 'primary' : 'secondary'} disabled={busy} onClick={() => run(() => transition(o.id, s, 'admin', s === 'paid' ? 'offline payment recorded' : undefined))}>
                                {adminLabel[s] ?? t(`status.${s}`)}
                              </Button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ))}

        {tab === 'catalog' && (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,360px)_1fr]">
            <section aria-labelledby="cat-h">
              <h2 id="cat-h" className="mb-3 text-lg">{t('flow.categories')}</h2>
              <ul className="divide-y divide-line rounded-2xl bg-surface ring-1 ring-line">
                {categories.map((c) => {
                  const on = !inactiveCategories.includes(c.id)
                  return (
                    <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span>
                        <span className="block font-medium">{pick(c.name)}</span>
                        <span className={`text-[13px] ${on ? 'text-success' : 'text-ink-2'}`}>{on ? t('flow.visible') : t('flow.hidden')}</span>
                      </span>
                      <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => setCategoryActive(c.id, !on))}>{on ? t('flow.hide') : t('flow.show')}</Button>
                    </li>
                  )
                })}
              </ul>
            </section>
            <section aria-labelledby="list-h" className="min-w-0">
              <h2 id="list-h" className="mb-3 text-lg">{t('flow.listings')}</h2>
              <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
                <table className="w-full min-w-[560px] bg-surface text-left text-sm">
                  <thead className="bg-sand text-[12.5px] text-ink-2">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-medium">{t('flow.product')}</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">{t('admin.company')}</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium">{t('companyDash.basePrice')}</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">{t('common.status')}</th>
                      <th scope="col" className="px-4 py-2.5"><span className="sr-only">{t('common.actions')}</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {offerings.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-medium">{pick(productBySlug(o.productSlug)?.name ?? { ka: o.productSlug, en: o.productSlug })}</td>
                        <td className="px-4 py-3 text-ink-2">{pick(companyById(o.companyId)?.name ?? { ka: '—', en: '—' })}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{money(o.baseUnit)}</td>
                        <td className="px-4 py-3">
                          {o.moderatedOff ? <Badge tone="danger">{t('flow.hidden')}</Badge> : o.active ? <Badge tone="success">{t('companyDash.active')}</Badge> : <Badge>{t('companyDash.paused')}</Badge>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => moderateOffering(o.id, !o.moderatedOff))}>{o.moderatedOff ? t('flow.show') : t('flow.hide')}</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {tab === 'settings' && (
          <div className="grid max-w-3xl gap-6">
            <section aria-labelledby="rate-title" className="rounded-2xl bg-surface p-6 ring-1 ring-line">
              <h2 id="rate-title" className="text-lg">{t('admin.rate')}</h2>
              <p className="mt-1 text-sm text-ink-2">{t('admin.rateLead')}</p>
              <div className="mt-6 flex flex-wrap items-center gap-6">
                <div role="radiogroup" aria-labelledby="rate-title" className="inline-flex rounded-full bg-sand p-1">
                  {[15, 16, 17, 18].map((v) => (
                    <button key={v} type="button" role="radio" aria-checked={pct === v} onClick={() => { setPct(v); setSaved(false) }} className={`h-10 rounded-full px-5 font-semibold tabular-nums transition-colors ${pct === v ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'}`}>
                      {v}%
                    </button>
                  ))}
                </div>
                <Button disabled={busy || pct === Math.round(commissionRate * 100)} onClick={() => run(async () => { await setCommissionRate(pct / 100); setSaved(true) })}>
                  {saved ? t('common.saved') : t('common.save')}
                </Button>
                <p className="text-sm text-ink-2" aria-live="polite">{t('admin.current', { pct: Math.round(commissionRate * 100) })}</p>
              </div>
            </section>
            {backend === 'demo' && (
              <section aria-labelledby="reset-title" className="rounded-2xl border border-dashed border-line p-6">
                <h2 id="reset-title" className="text-lg">{t('admin.reset')}</h2>
                <p className="mt-1 text-sm text-ink-2">{t('admin.resetLead')}</p>
                <Button variant="secondary" className="mt-4" onClick={() => { if (window.confirm(t('admin.resetLead'))) resetDemo() }}>
                  {t('admin.reset')}
                </Button>
              </section>
            )}
          </div>
        )}

        {tab === 'activity' &&
          (activity.length === 0 ? (
            <EmptyState title={t('flow.noActivity')} />
          ) : (
            <ol className="divide-y divide-line rounded-2xl bg-surface ring-1 ring-line">
              {activity.map((a, i) => (
                <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3 text-sm">
                  <span>
                    <span className="font-medium">{a.action}</span> <span className="text-ink-2">{a.detail}</span>
                  </span>
                  <span className="text-[13px] text-ink-2">{a.actor} · <time dateTime={a.at}>{date(a.at)}</time></span>
                </li>
              ))}
            </ol>
          ))}
      </div>
    </DashboardShell>
  )
}
