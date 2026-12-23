import { Link } from 'react-router-dom'
import { ArrowRight, FileText, Trash2 } from 'lucide-react'
import { productBySlug } from '@/data/catalog'
import { priceFor, useStore, type CartItem } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { ButtonLink, Container, DemoTag, EmptyState, PageHeader, QtyStepper } from '@/components/ui'

/** Cart lines grouped by printer, with live prices. Shared by cart and checkout. */
export function useCartGroups() {
  const { cart, offerings, companyById } = useStore()
  const groups = new Map<string, { item: CartItem; unit: number; total: number }[]>()
  for (const item of cart) {
    const off = offerings.find((o) => o.id === item.offeringId)
    if (!off) continue
    const p = priceFor(off, item.options, item.qty)
    groups.set(off.companyId, [...(groups.get(off.companyId) ?? []), { item, ...p }])
  }
  return [...groups].map(([companyId, lines]) => ({
    company: companyById(companyId)!,
    lines,
    offeringFor: (id: string) => offerings.find((o) => o.id === id)!,
    subtotal: lines.reduce((a, l) => a + l.total, 0),
  }))
}

export function optionSummary(slug: string, options: Record<string, string>, pick: (v: { ka: string; en: string }) => string) {
  const p = productBySlug(slug)
  return p?.options.map((g) => pick(g.values.find((v) => v.id === options[g.id])?.label ?? g.values[0].label)).join(' · ') ?? ''
}

export default function CartPage() {
  const { t, pick, money } = useT()
  const { setCartQty, removeFromCart } = useStore()
  const groups = useCartGroups()
  const total = groups.reduce((a, g) => a + g.subtotal, 0)

  return (
    <Container>
      <PageHeader title={t('cart.title')} />
      {groups.length === 0 ? (
        <EmptyState
          art={<ProductArt kind="tote" className="w-full" />}
          title={t('cart.empty')}
          lead={t('cart.emptyLead')}
          action={<ButtonLink to="/catalog">{t('landing.ctaBrowse')}</ButtonLink>}
        />
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
          <div className="flex flex-col gap-8">
            {groups.length > 1 && <p className="text-sm text-ink-2">{t('cart.splitNote')}</p>}
            {groups.map((g) => (
              <section key={g.company.id} aria-label={pick(g.company.name)} className="rounded-2xl bg-surface ring-1 ring-line">
                <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                    {t('cart.fromPrinter', { name: pick(g.company.name) })} <DemoTag />
                  </h2>
                  <p className="text-sm text-ink-2">{pick(g.company.city)}</p>
                </header>
                <ul className="divide-y divide-line">
                  {g.lines.map(({ item, unit, total: lineTotal }) => {
                    const off = g.offeringFor(item.offeringId)
                    const product = productBySlug(off.productSlug)!
                    return (
                      <li key={item.id} className="grid grid-cols-[72px_1fr] gap-4 p-5 sm:grid-cols-[88px_1fr_auto]">
                        <Link to={`/products/${product.slug}`} className="grid aspect-square place-items-center rounded-xl bg-sand">
                          <ProductArt kind={product.art} className="w-[85%]" />
                        </Link>
                        <div className="min-w-0">
                          <p className="font-semibold">{pick(product.name)}</p>
                          <p className="text-sm text-ink-2">{optionSummary(product.slug, item.options, pick)}</p>
                          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-2">
                            <FileText className="size-3.5" aria-hidden />
                            <span className="truncate">{item.design ? t('cart.design', { name: item.design.fileName }) : t('cart.noDesign')}</span>
                          </p>
                          <div className="mt-3 flex items-center gap-3">
                            <QtyStepper value={item.qty} min={product.minQty} onChange={(n) => void setCartQty(item.id, n).catch(() => undefined)} label={`${t('common.qty')}: ${pick(product.name)}`} />
                            <button type="button" onClick={() => void removeFromCart(item.id).catch(() => undefined)} className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-sand hover:text-danger" aria-label={`${t('common.remove')}: ${pick(product.name)}`}>
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </div>
                        </div>
                        <div className="col-start-2 text-left sm:col-start-3 sm:text-right">
                          <p className="font-semibold tabular-nums">{money(lineTotal)}</p>
                          <p className="text-[13px] text-ink-2 tabular-nums">
                            {money(unit)} {t('common.perUnit')}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl bg-surface p-6 ring-1 ring-line">
              <dl className="space-y-2.5 text-[15px]">
                {groups.map((g) => (
                  <div key={g.company.id} className="flex justify-between gap-4">
                    <dt className="text-ink-2">{pick(g.company.name)}</dt>
                    <dd className="tabular-nums">{money(g.subtotal)}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-2">{t('common.delivery')}</dt>
                  <dd className="text-right text-[13.5px] text-ink-2">{t('cart.deliveryLater')}</dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-line pt-4">
                  <dt className="font-medium">{t('common.subtotal')}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{money(total)}</dd>
                </div>
              </dl>
              <ButtonLink to="/checkout" size="lg" className="mt-6 w-full">
                {t('cart.checkout')}
                <ArrowRight className="size-[18px]" aria-hidden />
              </ButtonLink>
            </div>
          </aside>
        </div>
      )}
    </Container>
  )
}
