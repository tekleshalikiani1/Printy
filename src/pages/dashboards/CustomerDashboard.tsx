import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, RotateCcw, Sparkles } from 'lucide-react'
import { nextStatuses, type OrderStatus } from '@shared/orderStatus'
import { useAction, useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Badge, Button, ButtonLink, EmptyState, ErrorNotice, Notice, PageLoading, Spinner, StatusBadge, Unavailable } from '@/components/ui'
import { DashboardShell, OrderItems, OrderRowButton, Timeline } from './shared'

export default function CustomerDashboard() {
  const { t, pick, money } = useT()
  const { session, orders, companyById, transition, reorder, ready, backend } = useStore()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const placed = Number(params.get('placed') || 0)
  // Supabase RLS already limits rows to the signed-in customer; demo mode filters here.
  const mine = backend === 'supabase' ? orders : orders.filter((o) => o.customerId === session!.userId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = mine.find((o) => o.id === selectedId) ?? mine[0] ?? null
  const { busy, error, run } = useAction()
  const [reorderMsg, setReorderMsg] = useState<string | null>(null)

  if (!ready) return <PageLoading />

  const actionLabel: Partial<Record<OrderStatus, string>> = {
    completed: t('account.confirm'),
    cancelled: t('account.cancelOrder'),
    refunded: t('account.cancelOrder'),
    disputed: t('account.dispute'),
  }
  // Customers confirm straight to completed; "delivered" is the printer's step.
  const actions = selected ? nextStatuses(selected.status, 'customer').filter((s) => s !== 'delivered') : []

  const doReorder = (id: string) =>
    run(async () => {
      const n = await reorder(id)
      if (n > 0) navigate('/cart')
      else setReorderMsg(t('flow.reorderNone'))
    })

  return (
    <DashboardShell
      title={t('account.hello', { name: session!.name })}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          {session!.email}
          {session!.guest && <Badge tone="lime">{t('account.guest')}</Badge>}
        </span>
      }
    >
      {placed > 0 && (
        <div className="rise mb-8" role="status">
          <Notice tone="success" icon={<CheckCircle2 className="size-4" />}>
            <strong className="font-semibold">{t('checkout.success', { count: placed })}.</strong> {t('checkout.successLead')}{' '}
            <button type="button" className="underline underline-offset-2" onClick={() => setParams({}, { replace: true })}>
              {t('nav.close')}
            </button>
          </Notice>
        </div>
      )}
      {session!.guest && (
        <div className="mb-8">
          <Notice tone="primary">{t('flow.guestBrowse')}</Notice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="orders-title" className="min-w-0">
          <h2 id="orders-title" className="mb-4 text-xl">{t('account.orders')}</h2>
          {mine.length === 0 ? (
            <EmptyState art={<ProductArt kind="poster" className="w-full" />} title={t('account.noOrders')} lead={t('account.noOrdersLead')} action={<ButtonLink to="/catalog">{t('landing.ctaBrowse')}</ButtonLink>} />
          ) : (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,320px)_1fr]">
              <ul className="flex flex-col gap-2">
                {mine.map((o) => (
                  <li key={o.id}>
                    <OrderRowButton order={o} selected={o.id === selected?.id} onSelect={() => setSelectedId(o.id)} meta={pick(companyById(o.companyId)?.name ?? { ka: '—', en: '—' })} />
                  </li>
                ))}
              </ul>
              {selected && (
                <article aria-labelledby="order-title" className="min-w-0 rounded-2xl bg-surface p-6 ring-1 ring-line">
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 id="order-title" className="text-lg tabular-nums">{t('account.order', { number: selected.number })}</h3>
                      <p className="text-sm text-ink-2">
                        {pick(companyById(selected.companyId)?.name ?? { ka: '—', en: '—' })} · {t(`delivery.${selected.deliveryMethod}`)}
                      </p>
                    </div>
                    <StatusBadge status={selected.status} />
                  </header>
                  {selected.status === 'pending_payment' && (
                    <div className="mt-4">
                      <Notice tone="warning" icon={<Clock className="size-4" />}>{t('flow.payNotConnectedLead')}</Notice>
                    </div>
                  )}
                  <div className="mt-5">
                    <OrderItems order={selected} />
                  </div>
                  <dl className="mt-3 space-y-1.5 border-t border-line pt-4 text-sm">
                    <div className="flex justify-between"><dt className="text-ink-2">{t('common.delivery')}</dt><dd className="tabular-nums">{selected.deliveryFee ? money(selected.deliveryFee) : t('common.free')}</dd></div>
                    <div className="flex justify-between text-base"><dt className="font-medium">{t('common.total')}</dt><dd className="font-semibold tabular-nums">{money(selected.total)}</dd></div>
                  </dl>
                  <h4 className="mb-3 mt-8 text-sm font-semibold">{t('account.timeline')}</h4>
                  <Timeline order={selected} />
                  <div className="mt-8 space-y-3 border-t border-line pt-5">
                    <ErrorNotice error={error} />
                    {reorderMsg && <Notice>{reorderMsg}</Notice>}
                    <div className="flex flex-wrap gap-2">
                      {actions.map((s, i) => (
                        <Button key={s} variant={i === 0 && s !== 'cancelled' && s !== 'refunded' ? 'primary' : 'secondary'} size="sm" disabled={busy} onClick={() => run(() => transition(selected.id, s, 'customer'))}>
                          {actionLabel[s] ?? t(`status.${s}`)}
                        </Button>
                      ))}
                      <Button variant="ghost" size="sm" disabled={busy} onClick={() => doReorder(selected.id)}>
                        {busy ? <Spinner /> : <RotateCcw className="size-4" aria-hidden />}
                        {t('flow.reorder')}
                      </Button>
                    </div>
                  </div>
                </article>
              )}
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl bg-ink p-6 text-white">
            <p className="flex items-center gap-2 font-semibold text-white">
              <Sparkles className="size-4 text-lime" aria-hidden /> {t('account.premium')}
            </p>
            <p className="mt-2 text-sm text-white/85">{t('account.premiumLead')}</p>
            <p className="mt-4 text-2xl font-semibold text-white">{t('account.premiumPrice')}</p>
            <div className="mt-4 [&_button]:border-white/40 [&_button]:text-white [&_p]:text-white/80">
              <Unavailable label={t('account.subscribe')} reason={t('account.subscribeReason')} block />
            </div>
            <ButtonLink to="/ai" variant="ghost" size="sm" className="mt-3 !text-white hover:!bg-white/10">
              {t('ai.title')}
            </ButtonLink>
          </div>
        </aside>
      </div>
    </DashboardShell>
  )
}
