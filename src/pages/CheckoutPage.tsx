import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CreditCard, LogIn } from 'lucide-react'
import type { DeliveryMethod } from '@/data/catalog'
import { useAction, useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { Button, ButtonLink, Choice, Container, EmptyState, ErrorNotice, Field, Input, PageHeader, Spinner } from '@/components/ui'
import { optionSummary, useCartGroups } from './CartPage'
import { productBySlug } from '@/data/catalog'

export default function CheckoutPage() {
  const { t, pick, money } = useT()
  const { session, placeOrders } = useStore()
  const groups = useCartGroups()
  const navigate = useNavigate()
  const { busy, error, run } = useAction()
  const [form, setForm] = useState({ name: session?.guest ? '' : (session?.name ?? ''), email: session?.email ?? '', phone: '', address: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({})
  const [delivery, setDelivery] = useState<Record<string, DeliveryMethod>>(() =>
    Object.fromEntries(groups.map((g) => [g.company.id, g.offeringFor(g.lines[0].item.offeringId).delivery[0]])),
  )

  if (!session || session.guest)
    return (
      <Container className="py-20">
        <EmptyState
          art={<LogIn className="mx-auto size-9 text-ink-2" aria-hidden />}
          title={t('checkout.needSignIn')}
          lead={session?.guest ? t('errors.signInToOrder') : t('checkout.needSignInLead')}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink to="/login?next=/checkout">{t('nav.signIn')}</ButtonLink>
              <ButtonLink to="/register?next=/checkout" variant="secondary">{t('auth.register')}</ButtonLink>
            </div>
          }
        />
      </Container>
    )

  if (groups.length === 0)
    return (
      <Container className="py-20">
        <EmptyState title={t('cart.empty')} lead={t('cart.emptyLead')} action={<ButtonLink to="/catalog">{t('landing.ctaBrowse')}</ButtonLink>} />
      </Container>
    )

  const feeFor = (companyId: string) => {
    const g = groups.find((x) => x.company.id === companyId)!
    return delivery[companyId] === 'pickup' ? 0 : g.offeringFor(g.lines[0].item.offeringId).deliveryFee
  }
  const itemsTotal = groups.reduce((a, g) => a + g.subtotal, 0)
  const deliveryTotal = groups.reduce((a, g) => a + feeFor(g.company.id), 0)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!form.name.trim()) next.name = t('common.required')
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = t('checkout.invalidEmail')
    if (form.phone.replace(/\D/g, '').length < 9) next.phone = t('checkout.invalidPhone')
    if (!form.address.trim()) next.address = t('common.required')
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(`co-${Object.keys(next)[0]}`)?.focus()
      return
    }
    await run(async () => {
      const n = await placeOrders({ name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim(), delivery })
      navigate(`/account?placed=${n}`)
    })
  }

  return (
    <Container>
      <PageHeader title={t('checkout.title')} />
      <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="contact" className="flex flex-col gap-5">
            <h2 id="contact" className="text-xl">{t('checkout.contact')}</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="co-name" label={t('checkout.name')} error={errors.name}>{(p) => <Input {...p} autoComplete="name" value={form.name} onChange={set('name')} />}</Field>
              <Field id="co-phone" label={t('checkout.phone')} error={errors.phone}>{(p) => <Input {...p} type="tel" autoComplete="tel" placeholder="5XX XX XX XX" value={form.phone} onChange={set('phone')} />}</Field>
              <div className="sm:col-span-2">
                <Field id="co-email" label={t('checkout.email')} error={errors.email}>{(p) => <Input {...p} type="email" autoComplete="email" value={form.email} onChange={set('email')} />}</Field>
              </div>
              <div className="sm:col-span-2">
                <Field id="co-address" label={t('checkout.address')} hint={t('checkout.addressHint')} error={errors.address}>
                  {(p) => <Input {...p} autoComplete="street-address" value={form.address} onChange={set('address')} />}
                </Field>
              </div>
            </div>
          </section>

          <section aria-labelledby="deliv" className="flex flex-col gap-6">
            <h2 id="deliv" className="text-xl">{t('common.delivery')}</h2>
            {groups.map((g) => {
              const off = g.offeringFor(g.lines[0].item.offeringId)
              return (
                <div key={g.company.id} className="rounded-2xl bg-surface p-5 ring-1 ring-line">
                  <Choice
                    legend={t('checkout.deliveryFor', { name: pick(g.company.name) })}
                    name={`d-${g.company.id}`}
                    value={delivery[g.company.id]}
                    options={off.delivery.map((d) => ({ value: d, label: `${t(`delivery.${d}`)} · ${d === 'pickup' || off.deliveryFee === 0 ? t('common.free') : money(off.deliveryFee)}` }))}
                    onChange={(v) => setDelivery((s) => ({ ...s, [g.company.id]: v }))}
                  />
                </div>
              )
            })}
          </section>

          <section aria-labelledby="pay" className="flex flex-col gap-4">
            <h2 id="pay" className="text-xl">{t('checkout.payment')}</h2>
            <div className="flex gap-4 rounded-2xl bg-warning-soft p-5">
              <CreditCard className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
              <div>
                <p className="font-semibold text-warning">{t('flow.payNotConnected')}</p>
                <p className="mt-1 text-sm text-ink-2">{t('flow.payNotConnectedLead')}</p>
              </div>
            </div>
          </section>
        </div>

        <aside aria-labelledby="co-summary" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-surface p-6 ring-1 ring-line">
            <h2 id="co-summary" className="text-lg">{t('customize.summary')}</h2>
            <ul className="mt-4 space-y-3 border-b border-line pb-4">
              {groups.flatMap((g) =>
                g.lines.map(({ item, total }) => {
                  const p = productBySlug(g.offeringFor(item.offeringId).productSlug)!
                  return (
                    <li key={item.id} className="flex justify-between gap-4 text-sm">
                      <span>
                        <span className="font-medium">{pick(p.name)} × {item.qty}</span>
                        <span className="block text-ink-2">{optionSummary(p.slug, item.options, pick)}</span>
                      </span>
                      <span className="tabular-nums">{money(total)}</span>
                    </li>
                  )
                }),
              )}
            </ul>
            <dl className="mt-4 space-y-2.5 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-ink-2">{t('common.subtotal')}</dt>
                <dd className="tabular-nums">{money(itemsTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-2">{t('common.delivery')}</dt>
                <dd className="tabular-nums">{deliveryTotal ? money(deliveryTotal) : t('common.free')}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line pt-4">
                <dt className="font-medium">{t('common.total')}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{money(itemsTotal + deliveryTotal)}</dd>
              </div>
            </dl>
            <div className="mt-6">
              <ErrorNotice error={error} />
            </div>
            <Button type="submit" size="lg" className="mt-4 w-full" disabled={busy}>
              {busy && <Spinner />}
              {busy ? t('flow.placing') : t('flow.placeOrder')}
            </Button>
          </div>
        </aside>
      </form>
    </Container>
  )
}
