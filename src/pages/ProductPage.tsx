import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react'
import { categoryById, productBySlug } from '@/data/catalog'
import { defaultOptions, useComparison } from '@/lib/compare'
import { useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { ButtonLink, Container, CropTile, DemoTag, EmptyState } from '@/components/ui'
import NotFoundPage from './NotFoundPage'

export function Breadcrumb({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 pt-8 text-sm text-ink-2 hover:text-ink">
      <ArrowLeft className="size-4" aria-hidden />
      {label}
    </Link>
  )
}

export default function ProductPage() {
  const { slug = '' } = useParams()
  const product = productBySlug(slug)
  const { t, pick, money } = useT()
  const { companyById } = useStore()
  const rows = useComparison(product, product ? defaultOptions(product) : {}, Math.max(1, product?.minQty ?? 1))
  if (!product) return <NotFoundPage />
  const cat = categoryById(product.category)!

  return (
    <Container>
      <Breadcrumb to={`/catalog?category=${cat.id}`} label={pick(cat.name)} />
      <div className="grid gap-10 pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <CropTile className="grid aspect-square place-items-center p-10 sm:p-16">
          <ProductArt kind={product.art} className="w-full max-w-[460px]" label={pick(product.name)} />
        </CropTile>
        <div className="lg:py-6">
          <h1 className="text-3xl sm:text-[44px] sm:leading-[1.1]">{pick(product.name)}</h1>
          {rows.length > 0 && (
            <p className="mt-4 text-lg">
              <span className="text-ink-2">{t('product.fromPrice')} </span>
              <strong className="font-semibold tabular-nums">{money(rows[0].unit)}</strong>
              <span className="text-ink-2"> · {t('common.printers', { count: rows.length })}</span>
            </p>
          )}
          <p className="mt-6 max-w-[60ch] text-ink-2">{pick(product.description)}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to={`/products/${slug}/customize`} size="lg">
              {t('product.customize')}
              <ArrowRight className="size-[18px]" aria-hidden />
            </ButtonLink>
            {rows.length > 1 && (
              <ButtonLink to={`/products/${slug}/compare`} variant="secondary" size="lg">
                {t('product.compare', { count: rows.length })}
              </ButtonLink>
            )}
          </div>

          <dl className="mt-10 divide-y divide-line border-y border-line text-[15px]">
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-ink-2">{t('product.options')}</dt>
              <dd className="text-right">{product.options.map((g) => `${pick(g.label)} (${g.values.length})`).join(' · ')}</dd>
            </div>
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-ink-2">{t('product.formats')}</dt>
              <dd>{product.formats}</dd>
            </div>
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-ink-2">{t('product.minDpi')}</dt>
              <dd className="tabular-nums">{product.minDpi} DPI</dd>
            </div>
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-ink-2">{t('product.minQty')}</dt>
              <dd className="tabular-nums">{product.minQty}</dd>
            </div>
          </dl>
        </div>
      </div>

      <section aria-labelledby="printers-title" className="mt-20">
        <div className="flex items-end justify-between">
          <h2 id="printers-title" className="text-2xl">
            {t('product.printersTitle')}
          </h2>
          {rows.length > 1 && (
            <Link to={`/products/${slug}/compare`} className="text-[15px] font-medium text-primary hover:underline">
              {t('landing.compareOpen')}
            </Link>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={t('product.noOfferings')} />
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.slice(0, 3).map((r) => {
              const c = companyById(r.offering.companyId)!
              return (
                <li key={r.offering.id} className="flex flex-col rounded-2xl bg-surface p-5 ring-1 ring-line">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{pick(c.name)}</p>
                      <p className="text-sm text-ink-2">{pick(c.city)}</p>
                    </div>
                    <DemoTag />
                  </div>
                  <p className="mt-4 flex items-center gap-1.5 text-sm text-ink-2">
                    <Clock className="size-4" aria-hidden /> {t('common.days', { count: r.offering.productionDays })}
                  </p>
                  <p className="mt-1 text-sm text-ink-2">{t('common.noReviews')}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                    <p className="text-lg font-semibold tabular-nums">{money(r.unit)}</p>
                    <Link to={`/products/${slug}/customize?offering=${encodeURIComponent(r.offering.id)}`} className="text-[15px] font-medium text-primary hover:underline">
                      {t('compare.choose')}
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </Container>
  )
}
