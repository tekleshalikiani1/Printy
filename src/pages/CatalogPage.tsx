import { Link, useSearchParams } from 'react-router-dom'
import { categories, products, type CategoryId, type Product } from '@/data/catalog'
import { defaultOptions } from '@/lib/compare'
import { priceFor, useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Container, CropTile, EmptyState, PageHeader, Select, cx } from '@/components/ui'

type Sort = 'popular' | 'price' | 'fast'

export function useProductStats() {
  const { publicOfferings } = useStore()
  return (p: Product) => {
    const offs = publicOfferings.filter((o) => o.productSlug === p.slug)
    if (!offs.length) return null
    const prices = offs.map((o) => priceFor(o, defaultOptions(p), Math.max(1, p.minQty)).unit)
    return { count: offs.length, from: Math.min(...prices), minDays: Math.min(...offs.map((o) => o.productionDays)) }
  }
}

export default function CatalogPage() {
  const { t, pick, money } = useT()
  const [params, setParams] = useSearchParams()
  const category = (params.get('category') ?? 'all') as CategoryId | 'all'
  const sort = (params.get('sort') ?? 'popular') as Sort
  const stats = useProductStats()
  const { inactiveCategories } = useStore()
  const visibleCats = categories.filter((c) => !inactiveCategories.includes(c.id))

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value === 'all' || value === 'popular') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const list = products
    .filter((p) => !inactiveCategories.includes(p.category) && (category === 'all' || p.category === category))
    .map((p) => ({ p, s: stats(p) }))
    .sort((a, b) => {
      if (sort === 'price') return (a.s?.from ?? Infinity) - (b.s?.from ?? Infinity)
      if (sort === 'fast') return (a.s?.minDays ?? Infinity) - (b.s?.minDays ?? Infinity)
      return 0
    })

  const cats = [{ id: 'all' as const, label: t('catalog.all') }, ...visibleCats.map((c) => ({ id: c.id, label: pick(c.name) }))]

  return (
    <Container>
      <PageHeader title={t('catalog.title')} lead={t('catalog.lead')} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[220px_1fr]">
        <aside aria-label={t('catalog.categories')} className="min-w-0">
          <h2 className="sr-only">{t('catalog.categories')}</h2>
          <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
            {cats.map((c) => (
              <li key={c.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={category === c.id}
                  onClick={() => set('category', c.id)}
                  className={cx(
                    'h-10 w-full rounded-full px-4 text-left text-[14.5px] transition-colors lg:rounded-xl lg:px-3',
                    category === c.id ? 'bg-ink text-white lg:bg-sand lg:font-semibold lg:text-ink' : 'bg-surface text-ink-2 ring-1 ring-inset ring-line hover:text-ink lg:bg-transparent lg:ring-0',
                  )}
                >
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section aria-live="polite" className="min-w-0">
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="text-sm text-ink-2">{t('catalog.results', { count: list.length })}</p>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-ink-2">{t('catalog.sort')}</span>
              <Select value={sort} onChange={(e) => set('sort', e.target.value)} className="!h-10 !w-auto">
                <option value="popular">{t('catalog.sortPopular')}</option>
                <option value="price">{t('catalog.sortPrice')}</option>
                <option value="fast">{t('catalog.sortFast')}</option>
              </Select>
            </label>
          </div>
          {list.length === 0 ? (
            <EmptyState title={t('catalog.empty')} />
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-6">
              {list.map(({ p, s }, i) => (
                <li key={p.slug}>
                  <Link to={`/products/${p.slug}`} className="group block">
                    <CropTile className="grid aspect-[4/5] place-items-center p-6">
                      <ProductArt kind={p.art} variant={i} className="w-full transition-transform duration-500 ease-out group-hover:-translate-y-1.5" />
                    </CropTile>
                    <div className="mt-4 flex items-start justify-between gap-3">
                      <h3 className="text-[16px] font-semibold leading-snug group-hover:text-primary">{pick(p.name)}</h3>
                      {s && (
                        <p className="shrink-0 text-right text-[15px] font-semibold tabular-nums">
                          <span className="block text-[12px] font-normal text-ink-2">{t('common.from')}</span>
                          {money(s.from)}
                        </p>
                      )}
                    </div>
                    <p className="mt-1 text-[13.5px] text-ink-2">{s ? `${t('common.printers', { count: s.count })} · ${t('common.days', { count: s.minDays })}+` : t('product.noOfferings')}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Container>
  )
}
