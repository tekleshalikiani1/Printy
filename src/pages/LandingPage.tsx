import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Clock, X } from 'lucide-react'
import { categories, productBySlug, products, type CategoryId } from '@/data/catalog'
import { defaultOptions, useComparison } from '@/lib/compare'
import { useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Badge, ButtonLink, Container, CropTile, DemoTag, cx } from '@/components/ui'
import { ACADEMIC_MODE } from '@/academic/config'
import { GrantSection } from '@/academic/Academic'

const heroProducts = ['poster', 'mug', 'business-cards', 'stickers'] as const

function HeroComparison() {
  const { t, pick, money } = useT()
  const { companyById } = useStore()
  const [slug, setSlug] = useState<(typeof heroProducts)[number]>('poster')
  const product = productBySlug(slug)!
  const qty = Math.max(product.minQty, 1)
  const rows = useComparison(product, defaultOptions(product), qty).slice(0, 4)

  return (
    <div className="min-w-0 rounded-[24px] bg-surface p-2 shadow-pop ring-1 ring-line">
      <div className="flex items-center gap-4 rounded-[18px] bg-sand p-4">
        <ProductArt kind={product.art} className="size-20 shrink-0" />
        <div className="min-w-0">
          <p className="font-semibold">{t('landing.compareTitle')}</p>
          <p className="text-[13px] text-ink-2">{t('landing.compareCaption')}</p>
        </div>
      </div>
      <div role="tablist" aria-label={t('landing.compareTitle')} className="flex flex-wrap gap-1.5 px-3 pt-4">
        {heroProducts.map((s) => (
          <button
            key={s}
            role="tab"
            type="button"
            aria-selected={slug === s}
            onClick={() => (document.startViewTransition ? document.startViewTransition(() => flushSync(() => setSlug(s))) : setSlug(s))}
            className={cx('h-9 shrink-0 rounded-full px-3.5 text-[13.5px] font-medium transition-colors', slug === s ? 'bg-ink text-white' : 'bg-bg text-ink-2 hover:text-ink')}
          >
            {pick(productBySlug(s)!.name)}
          </button>
        ))}
      </div>
      <div role="tabpanel">
      <ul className="divide-y divide-line px-3 py-2">
        {rows.map((r) => {
          const c = companyById(r.offering.companyId)!
          return (
            // rows are keyed by printer; a view transition slides each to its new rank
            <li key={c.id} className="flex items-center gap-3 py-3" style={{ viewTransitionName: `hero-${c.id}` }}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary-hover">{pick(c.name).slice(-1)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-medium">{pick(c.name)}</p>
                <p className="flex items-center gap-1.5 text-[13px] text-ink-2">
                  {pick(c.city)} · <Clock className="size-3.5" aria-hidden /> {t('common.days', { count: r.offering.productionDays })}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold tabular-nums">{money(r.unit)}</p>
                <div className="mt-0.5 flex justify-end gap-1">
                  {r.cheapest && <Badge tone="lime" className="!px-2 !text-[11.5px]">{t('landing.cheapest')}</Badge>}
                  {r.fastest && !r.cheapest && <Badge tone="primary" className="!px-2 !text-[11.5px]">{t('landing.fastest')}</Badge>}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      </div>
      <Link to={`/products/${slug}/compare`} className="flex items-center justify-between rounded-[18px] px-4 py-3.5 text-[14.5px] font-medium text-primary hover:bg-primary-soft">
        {t('landing.compareOpen')}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  )
}

function Hero() {
  const { t, lang } = useT()
  const [first, ...rest] = t('landing.heroTitle').split(' ')
  return (
    <section className="pb-20 pt-12 sm:pt-20 lg:pb-28">
      <Container className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <div>
          <h1 className={cx('font-semibold tracking-[-0.035em]', lang === 'ka' ? 'text-[44px] leading-[1.12] sm:text-[64px]' : 'text-[52px] leading-[1.02] sm:text-[84px]')}>
            {first} {rest.slice(0, -1).join(' ')} <span className="marker">{rest.at(-1)}</span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-ink-2 sm:text-lg">{t('landing.heroLead')}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink to="/catalog" size="lg">
              {t('landing.ctaBrowse')}
              <ArrowRight className="size-[18px]" aria-hidden />
            </ButtonLink>
            <ButtonLink to="/products/poster/compare" size="lg" variant="secondary">
              {t('landing.ctaCompare')}
            </ButtonLink>
          </div>
        </div>
        <HeroComparison />
      </Container>
    </section>
  )
}

function Problem() {
  const { t } = useT()
  const pairs = [1, 2, 3, 4].map((n) => [t(`landing.pain${n}`), t(`landing.gain${n}`)] as const)
  return (
    <section aria-labelledby="problem-title" className="border-t border-line py-20 sm:py-28">
      <Container>
        <div className="max-w-3xl">
          <h2 id="problem-title" className="text-3xl sm:text-[44px] sm:leading-[1.1]">
            {t('landing.problemTitle')}
          </h2>
          <p className="mt-5 max-w-2xl text-lg text-ink-2">{t('landing.problemLead')}</p>
        </div>
        <div className="mt-14 overflow-hidden rounded-2xl ring-1 ring-line">
          <div className="hidden grid-cols-2 bg-sand text-sm font-semibold sm:grid">
            <p className="px-5 py-3 text-ink-2 sm:px-8">{t('landing.without')}</p>
            <p className="bg-ink px-5 py-3 text-white sm:px-8">{t('landing.with')}</p>
          </div>
          {pairs.map(([pain, gain]) => (
            <div key={pain} className="grid border-t border-line first-of-type:border-t-0 sm:grid-cols-2 sm:first-of-type:border-t">
              <p className="flex gap-3 px-5 pb-1 pt-5 text-ink-2 sm:px-8 sm:py-5">
                <X className="mt-1 size-4 shrink-0 text-ink-3" aria-hidden />
                {pain}
              </p>
              <p className="flex gap-3 px-5 pb-5 pt-1 font-medium sm:bg-surface sm:px-8 sm:py-5">
                <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                {gain}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}

function Categories() {
  const { t, pick } = useT()
  const { inactiveCategories } = useStore()
  const visible = categories.filter((c) => !inactiveCategories.includes(c.id))
  const art = (id: CategoryId) => products.find((p) => p.category === id)!.art
  const first = visible[0]
  if (!first) return null
  return (
    <section aria-labelledby="cat-title" className="pb-20 sm:pb-28">
      <Container>
        <div className="flex items-end justify-between gap-6">
          <h2 id="cat-title" className="text-3xl sm:text-[44px]">
            {t('landing.categoriesTitle')}
          </h2>
          <Link to="/catalog" className="hidden shrink-0 items-center gap-1.5 text-[15px] font-medium text-primary hover:underline sm:inline-flex">
            {t('common.seeAll')} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          <li className="col-span-2 lg:row-span-2">
            <Link to={`/catalog?category=${first.id}`} className="group flex h-full flex-col">
              <CropTile className="grid flex-1 place-items-center p-8">
                <ProductArt kind={art(first.id)} className="w-full max-w-[340px] transition-transform duration-500 ease-out group-hover:-translate-y-1.5" />
              </CropTile>
              <p className="mt-4 text-xl font-semibold">{pick(first.name)}</p>
              <p className="text-ink-2">{pick(first.blurb)}</p>
            </Link>
          </li>
          {visible.slice(1).map((c, i) => (
            <li key={c.id}>
              <Link to={`/catalog?category=${c.id}`} className="group block">
                <CropTile className="grid aspect-square place-items-center p-5">
                  <ProductArt kind={art(c.id)} variant={i + 1} className="w-full transition-transform duration-500 ease-out group-hover:-translate-y-1" />
                </CropTile>
                <p className="mt-3 font-semibold">{pick(c.name)}</p>
                <p className="text-sm text-ink-2">{pick(c.blurb)}</p>
              </Link>
            </li>
          ))}
          <li className="col-span-2 lg:col-span-1">
            <Link to="/catalog" className="group flex h-full min-h-40 items-end justify-between rounded-2xl bg-ink p-6 text-white">
              <span className="text-2xl font-semibold">{t('common.seeAll')}</span>
              <span className="grid size-12 place-items-center rounded-full bg-white text-ink transition-transform group-hover:translate-x-1">
                <ArrowRight className="size-5" aria-hidden />
              </span>
            </Link>
          </li>
        </ul>
      </Container>
    </section>
  )
}

function HowItWorks() {
  const { t } = useT()
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-20 bg-primary py-20 text-white sm:py-28">
      <Container>
        <h2 id="how-title" className="text-3xl text-white sm:text-[44px]">
          {t('landing.howTitle')}
        </h2>
        <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {[1, 2, 3, 4].map((n) => (
            <li key={n} className="relative">
              <div className="flex items-center gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[17px] font-semibold tabular-nums text-primary">{n}</span>
                {n < 4 && <span className="hidden h-px flex-1 bg-white/30 lg:block" aria-hidden />}
              </div>
              <h3 className="mt-6 text-xl text-white">{t(`landing.step${n}`)}</h3>
              <p className="mt-2 text-white/90">{t(`landing.step${n}d`)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}

function Benefits() {
  const { t } = useT()
  return (
    <section aria-label={`${t('landing.forCustomers')}, ${t('landing.forPrinters')}`} className="py-20 sm:py-28">
      <Container className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-[28px] bg-sand p-8 sm:p-12">
          <h2 className="text-2xl sm:text-3xl">{t('landing.forCustomers')}</h2>
          <ul className="mt-8 space-y-5">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="flex gap-4 text-[17px]">
                <Check className="mt-1 size-5 shrink-0 text-primary" aria-hidden />
                {t(`landing.cust${n}`)}
              </li>
            ))}
          </ul>
          <ButtonLink to="/catalog" className="mt-10">
            {t('landing.ctaBrowse')}
          </ButtonLink>
        </div>
        <div id="printers" className="scroll-mt-20 rounded-[28px] bg-ink p-8 text-white sm:p-12">
          <h2 className="text-2xl text-white sm:text-3xl">{t('landing.forPrinters')}</h2>
          <ul className="mt-8 space-y-5">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="flex gap-4 text-[17px]">
                <Check className="mt-1 size-5 shrink-0 text-white" aria-hidden />
                {t(`landing.print${n}`)}
              </li>
            ))}
          </ul>
          <ButtonLink to="/register?type=company" className="mt-10 !bg-white !text-ink hover:!bg-white/85">
            {t('landing.printersCta')}
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>
      </Container>
    </section>
  )
}

function Closing() {
  const { t } = useT()
  return (
    <section className="pb-8 pt-4">
      <Container>
        <div className="flex flex-col items-start gap-8 border-t border-line pt-16 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="max-w-xl text-3xl sm:text-[44px] sm:leading-[1.1]">{t('landing.closingTitle')}</h2>
          <div className="flex items-center gap-6">
            <div className="hidden gap-2 sm:flex" aria-hidden>
              {(['mug', 'stickers', 'cards'] as const).map((k, i) => (
                <span key={k} className="grid size-16 place-items-center rounded-2xl bg-sand">
                  <ProductArt kind={k} variant={i} className="size-14" />
                </span>
              ))}
            </div>
            <ButtonLink to="/catalog" size="lg">
              {t('landing.closingCta')}
              <ArrowRight className="size-[18px]" aria-hidden />
            </ButtonLink>
          </div>
        </div>
        <p className="mt-10 flex items-center gap-2 text-[13px] text-ink-2">
          <DemoTag /> {t('common.demoNotice')}
        </p>
      </Container>
    </section>
  )
}

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Problem />
      <Categories />
      <HowItWorks />
      <Benefits />
      {ACADEMIC_MODE && <GrantSection />}
      <Closing />
    </>
  )
}
