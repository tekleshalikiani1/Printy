import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useParams } from 'react-router-dom'
import { Clock, Store, Truck } from 'lucide-react'
import { productBySlug } from '@/data/catalog'
import { defaultOptions, useComparison } from '@/lib/compare'
import { useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Badge, Choice, Container, DemoTag, EmptyState, QtyStepper, buttonClass, cx } from '@/components/ui'
import { Breadcrumb } from './ProductPage'
import NotFoundPage from './NotFoundPage'

export default function ComparePage() {
  const { slug = '' } = useParams()
  const product = productBySlug(slug)
  const { t, pick, money } = useT()
  const { companyById } = useStore()
  const [options, setOptions] = useState<Record<string, string>>(() => (product ? defaultOptions(product) : {}))
  const [qty, setQty] = useState(Math.max(1, product?.minQty ?? 1))
  const [sort, setSort] = useState<'price' | 'time'>('price')
  const rows = useComparison(product, options, qty, sort)
  if (!product) return <NotFoundPage />

  const chooseHref = (offeringId: string) => {
    const q = new URLSearchParams({ offering: offeringId, qty: String(qty), ...options })
    return `/products/${slug}/customize?${q}`
  }

  return (
    <Container>
      <Breadcrumb to={`/products/${slug}`} label={pick(product.name)} />
      <div className="flex items-center gap-5 pb-8 pt-6">
        <span className="hidden size-20 shrink-0 place-items-center rounded-2xl bg-sand sm:grid">
          <ProductArt kind={product.art} className="size-16" />
        </span>
        <div>
          <h1 className="text-3xl sm:text-[40px] sm:leading-[1.1]">{t('compare.title')}</h1>
          <p className="mt-2 text-ink-2">{t('compare.lead')}</p>
        </div>
      </div>

      <div className="flex flex-col gap-6 rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6 lg:flex-row lg:flex-wrap lg:items-end lg:gap-x-10">
        {product.options.map((g) => (
          <Choice
            key={g.id}
            legend={pick(g.label)}
            name={`opt-${g.id}`}
            value={options[g.id]}
            options={g.values.map((v) => ({ value: v.id, label: pick(v.label) }))}
            onChange={(v) => setOptions((o) => ({ ...o, [g.id]: v }))}
          />
        ))}
        <div>
          <p className="mb-2 text-sm font-medium">{t('common.qty')}</p>
          <QtyStepper value={qty} min={product.minQty} onChange={setQty} label={t('common.qty')} />
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between gap-4">
        <p className="text-sm text-ink-2">{t('common.printers', { count: rows.length })}</p>
        <div role="group" aria-label={t('compare.sortBy')} className="inline-flex rounded-full bg-sand p-1 text-sm">
          {(['price', 'time'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={sort === s} onClick={() => (document.startViewTransition ? document.startViewTransition(() => flushSync(() => setSort(s))) : setSort(s))} className={cx('h-8 rounded-full px-4 font-medium transition-colors', sort === s ? 'bg-surface shadow-sm' : 'text-ink-2 hover:text-ink')}>
              {s === 'price' ? t('compare.byPrice') : t('compare.byTime')}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={t('product.noOfferings')} />
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-line">
          <table className="w-full text-left text-[15px]">
            <caption className="sr-only">{t('compare.title')}</caption>
            <thead className="hidden bg-sand text-[13px] text-ink-2 md:table-header-group">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">{t('compare.printer')}</th>
                <th scope="col" className="px-5 py-3 font-medium">{t('common.productionTime')}</th>
                <th scope="col" className="px-5 py-3 font-medium">{t('common.delivery')}</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">{t('compare.unit')}</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">{t('compare.totalFor', { count: qty })}</th>
                <th scope="col" className="px-5 py-3"><span className="sr-only">{t('common.actions')}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {rows.map((r, i) => {
                const c = companyById(r.offering.companyId)!
                return (
                  <tr key={r.offering.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 p-5 md:table-row md:p-0" style={{ viewTransitionName: `offer-${r.offering.id.replace(/[^a-z0-9-]/gi, '')}` }}>
                    <td className="md:px-5 md:py-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{pick(c.name)}</span>
                        <DemoTag />
                      </div>
                      <p className="text-sm text-ink-2">
                        {pick(c.city)} · {t('common.noReviews')}
                      </p>
                      <div className="mt-2 flex gap-1.5">
                        {r.cheapest && <Badge tone="lime">{t('landing.cheapest')}</Badge>}
                        {r.fastest && <Badge tone="primary">{t('landing.fastest')}</Badge>}
                      </div>
                    </td>
                    <td className="col-start-1 flex items-center gap-1.5 text-sm text-ink-2 md:table-cell md:px-5 md:py-5 md:text-[15px] md:text-ink">
                      <Clock className="size-4 md:hidden" aria-hidden />
                      {t('common.days', { count: r.offering.productionDays })}
                    </td>
                    <td className="col-start-1 text-sm text-ink-2 md:table-cell md:px-5 md:py-5">
                      <ul className="flex flex-wrap gap-x-3 gap-y-1">
                        {r.offering.delivery.map((d) => (
                          <li key={d} className="inline-flex items-center gap-1">
                            {d === 'pickup' ? <Store className="size-3.5" aria-hidden /> : <Truck className="size-3.5" aria-hidden />}
                            {t(`delivery.${d}`)}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="col-start-2 row-start-1 text-right md:table-cell md:px-5 md:py-5">
                      <span className="text-lg font-semibold tabular-nums md:text-[15px]">{money(r.unit)}</span>
                      <span className="block text-[12.5px] text-ink-2">{r.discountPct ? t('compare.discount', { pct: r.discountPct }) : t('common.perUnit')}</span>
                    </td>
                    <td className="col-start-2 row-start-2 text-right text-sm tabular-nums text-ink-2 md:table-cell md:px-5 md:py-5 md:text-[15px] md:font-semibold md:text-ink">
                      <span className="md:hidden">{t('common.total')}: </span>
                      {money(r.total)}
                    </td>
                    <td className="col-span-2 pt-2 md:table-cell md:px-5 md:py-5 md:text-right">
                      <Link to={chooseHref(r.offering.id)} className={buttonClass(i === 0 ? 'primary' : 'secondary', 'sm', 'w-full md:w-auto')}>
                        {t('compare.choose')}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  )
}
