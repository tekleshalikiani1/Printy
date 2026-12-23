import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Check, CheckCircle2, FileUp, Info, Sparkles } from 'lucide-react'
import { bestTier } from '@shared/pricing'
import { productBySlug, type Product } from '@/data/catalog'
import { defaultOptions, useComparison } from '@/lib/compare'
import { useAction, useStore, type DesignRef } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Button, ButtonLink, Choice, Container, CropTile, DemoTag, ErrorNotice, Field, Notice, QtyStepper, Select, Spinner } from '@/components/ui'
import { Breadcrumb } from './ProductPage'
import NotFoundPage from './NotFoundPage'

type Preflight = { kind: 'ok' | 'warn'; dpi: number } | { kind: 'vector' } | { kind: 'nosize'; w: number; h: number }

export const AI_DESIGN_KEY = 'printy-ai-design'
const ALLOWED = ['image/png', 'image/jpeg', 'image/svg+xml', 'application/pdf']
const MAX_BYTES = 50 * 1024 * 1024

/** Effective DPI of a raster file at the selected print size (PRD DES-02). */
export function effectiveDpi(px: [number, number], mm: [number, number]): number {
  const [pl, ps] = [Math.max(...px), Math.min(...px)]
  const [ml, ms] = [Math.max(...mm), Math.min(...mm)]
  return Math.floor(Math.min(pl / (ml / 25.4), ps / (ms / 25.4)))
}

function printSize(product: Product, options: Record<string, string>) {
  for (const g of product.options) {
    const v = g.values.find((x) => x.id === options[g.id])
    if (v?.printMm) return v.printMm
  }
  return undefined
}

type LocalDesign = DesignRef & { url?: string; vector?: boolean; file?: File }

export default function CustomizePage() {
  const { slug = '' } = useParams()
  const product = productBySlug(slug)
  const [params] = useSearchParams()
  const { t, pick, money } = useT()
  const { companyById, addToCart, backend, session } = useStore()
  const { busy, error, run, setError } = useAction()

  const [options, setOptions] = useState<Record<string, string>>(() => {
    if (!product) return {}
    const d = defaultOptions(product)
    for (const g of product.options) {
      const v = params.get(g.id)
      if (v && g.values.some((x) => x.id === v)) d[g.id] = v
    }
    return d
  })
  const [qty, setQty] = useState(() => Math.min(10000, Math.max(product?.minQty ?? 1, Number(params.get('qty')) || 1)))
  const rows = useComparison(product, options, qty)
  const [offeringId, setOfferingId] = useState(params.get('offering') ?? '')
  const [design, setDesign] = useState<LocalDesign | null>(null)
  const [added, setAdded] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // A design chosen on the AI page arrives through sessionStorage (data URL, demo-generated).
  useEffect(() => {
    const raw = sessionStorage.getItem(AI_DESIGN_KEY)
    if (!raw) return
    sessionStorage.removeItem(AI_DESIGN_KEY)
    const d = JSON.parse(raw) as { fileName: string; dataUrl: string; widthPx: number; heightPx: number }
    fetch(d.dataUrl)
      .then((r) => r.blob())
      .then((b) => setDesign({ fileName: d.fileName, widthPx: d.widthPx, heightPx: d.heightPx, url: d.dataUrl, file: new File([b], d.fileName, { type: b.type }), vector: b.type === 'image/svg+xml' }))
  }, [])
  useEffect(() => () => {
    if (design?.url?.startsWith('blob:')) URL.revokeObjectURL(design.url)
  }, [design])
  useEffect(() => setAdded(false), [options, qty, offeringId, design])

  if (!product) return <NotFoundPage />
  const row = rows.find((r) => r.offering.id === offeringId) ?? rows[0]
  const mm = printSize(product, options)

  let preflight: Preflight | null = null
  if (design) {
    if (design.vector) preflight = { kind: 'vector' }
    else if (!mm) preflight = { kind: 'nosize', w: design.widthPx, h: design.heightPx }
    else {
      const dpi = effectiveDpi([design.widthPx, design.heightPx], mm)
      preflight = { kind: dpi >= product.minDpi ? 'ok' : 'warn', dpi }
    }
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!ALLOWED.includes(file.type)) return setError('errors.fileType')
    if (file.size > MAX_BYTES) return setError('errors.fileSize')
    setError(null)
    if (file.type.startsWith('image/') && file.type !== 'image/svg+xml') {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => setDesign({ fileName: file.name, widthPx: img.naturalWidth, heightPx: img.naturalHeight, url, file })
      img.src = url
    } else {
      setDesign({ fileName: file.name, widthPx: 0, heightPx: 0, vector: true, file })
    }
  }

  const nextTier = row?.offering.tiers.filter((tr) => tr.minQty > qty).sort((a, b) => a.minQty - b.minQty)[0]
  const tier = row ? bestTier(qty, row.offering.tiers) : undefined
  const needsSignIn = backend === 'supabase' && !session

  const add = () =>
    run(async () => {
      if (!row) return
      const ref = design ? { fileName: design.fileName, widthPx: design.widthPx, heightPx: design.heightPx } : undefined
      await addToCart({ offeringId: row.offering.id, options, qty: Math.min(10000, qty), design: ref }, design?.file)
      setAdded(true)
    })

  return (
    <Container>
      <Breadcrumb to={`/products/${slug}`} label={pick(product.name)} />
      <h1 className="pb-8 pt-4 text-3xl sm:text-[40px]">
        {t('customize.title')}: {pick(product.name)}
      </h1>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
        <div className="flex min-w-0 flex-col gap-10">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.2fr_1fr]">
            <figure>
              <CropTile className="grid aspect-square place-items-center p-10">
                <ProductArt kind={product.art} className="w-full max-w-[380px]" label={pick(product.name)} designUrl={design?.url} />
              </CropTile>
              <figcaption className="mt-2 text-[13px] text-ink-2">{t('flow.previewOnProduct')}</figcaption>
            </figure>
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium">{t('flow.printFile')}</p>
              <CropTile tone="white" className="grid flex-1 place-items-center p-8 ring-1 ring-line">
                {design?.url ? (
                  <div className="relative bg-white p-2 shadow-card" style={{ aspectRatio: mm ? `${mm[0]} / ${mm[1]}` : undefined, width: mm && mm[0] < mm[1] ? '62%' : '88%' }}>
                    <img src={design.url} alt={design.fileName} className="size-full object-cover" />
                    <span className="pointer-events-none absolute inset-2 border border-dashed border-primary/70" aria-hidden />
                  </div>
                ) : (
                  <div className="text-center text-sm text-ink-2">
                    <FileUp className="mx-auto mb-2 size-6 text-ink-3" aria-hidden />
                    {design?.fileName ?? t('customize.noDesign')}
                  </div>
                )}
              </CropTile>
            </div>
          </div>

          <section aria-labelledby="design-title" className="flex flex-col gap-4">
            <h2 id="design-title" className="text-xl">{t('customize.design')}</h2>
            <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-medium">{design?.fileName ?? t('customize.upload')}</p>
                <p className="text-[13px] text-ink-2">{t('customize.uploadHint', { formats: product.formats })}</p>
              </div>
              <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.svg" className="sr-only" id="file" aria-label={t('customize.upload')} tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                  <FileUp className="size-4" aria-hidden />
                  {design ? t('customize.replace') : t('customize.upload')}
                </Button>
                <ButtonLink to={`/ai?product=${slug}`} variant="ghost">
                  <Sparkles className="size-4 text-primary" aria-hidden />
                  {t('customize.ai')} <DemoTag />
                </ButtonLink>
              </div>
            </div>
            <div aria-live="polite">
              {preflight?.kind === 'ok' && <Notice tone="success" icon={<CheckCircle2 className="size-4" />}>{t('customize.preflightOk', { dpi: preflight.dpi })}</Notice>}
              {preflight?.kind === 'warn' && <Notice tone="warning" icon={<AlertTriangle className="size-4" />}>{t('customize.preflightWarn', { dpi: preflight.dpi, min: product.minDpi })}</Notice>}
              {preflight?.kind === 'vector' && <Notice icon={<Info className="size-4" />}>{t('customize.preflightVector')}</Notice>}
              {preflight?.kind === 'nosize' && <Notice icon={<Info className="size-4" />}>{t('customize.preflightNoSize', { w: preflight.w, h: preflight.h })}</Notice>}
            </div>
          </section>

          <section aria-labelledby="opts" className="flex flex-col gap-7">
            <h2 id="opts" className="text-xl">{t('product.options')}</h2>
            {product.options.map((g) => (
              <Choice key={g.id} legend={pick(g.label)} name={`c-${g.id}`} value={options[g.id]} options={g.values.map((v) => ({ value: v.id, label: pick(v.label) }))} onChange={(v) => setOptions((o) => ({ ...o, [g.id]: v }))} />
            ))}
            <div>
              <p className="mb-2 text-sm font-medium">{t('common.qty')}</p>
              <div className="flex flex-wrap items-center gap-4">
                <QtyStepper value={qty} min={product.minQty} onChange={(n) => setQty(Math.min(10000, n))} label={t('common.qty')} />
                <p className="text-sm text-ink-2">
                  {product.minQty > 1 && `${t('customize.minQtyHint', { qty: product.minQty })} · `}
                  {nextTier && t('customize.tierHint', { qty: nextTier.minQty, pct: nextTier.discountBps / 100 })}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside aria-labelledby="summary" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-surface p-6 ring-1 ring-line">
            <h2 id="summary" className="text-lg">{t('customize.summary')}</h2>
            {rows.length === 0 ? (
              <p className="mt-4 text-ink-2">{t('product.noOfferings')}</p>
            ) : (
              <>
                <div className="mt-5">
                  <Field label={t('customize.printer')}>
                    {(p) => (
                      <Select {...p} value={row?.offering.id} onChange={(e) => setOfferingId(e.target.value)}>
                        {rows.map((r) => (
                          <option key={r.offering.id} value={r.offering.id}>
                            {pick(companyById(r.offering.companyId)!.name)} · {money(r.unit)} · {t('common.days', { count: r.offering.productionDays })}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Link to={`/products/${slug}/compare`} className="mt-2 inline-block text-[13.5px] font-medium text-primary hover:underline">
                    {t('landing.compareOpen')}
                  </Link>
                </div>
                <dl className="mt-6 space-y-2.5 border-t border-line pt-5 text-[15px]">
                  <div className="flex justify-between">
                    <dt className="text-ink-2">{t('compare.unit')}</dt>
                    <dd className="tabular-nums">{money(row.unit)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-ink-2">{t('common.qty')}</dt>
                    <dd className="tabular-nums">× {qty}</dd>
                  </div>
                  {tier && (
                    <div className="flex justify-between text-success">
                      <dt>{t('compare.discount', { pct: tier.discountBps / 100 })}</dt>
                      <dd>
                        <Check className="size-4" aria-hidden />
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-ink-2">{t('common.productionTime')}</dt>
                    <dd>{t('common.days', { count: row.offering.productionDays })}</dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-line pt-4">
                    <dt className="font-medium">{t('common.subtotal')}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{money(row.total)}</dd>
                  </div>
                </dl>
                <p className="mt-1 text-[13px] text-ink-2">{t('cart.deliveryLater')}</p>
                <div className="mt-4">
                  <ErrorNotice error={error} />
                </div>
                {needsSignIn ? (
                  <ButtonLink to={`/login?next=${encodeURIComponent(`/products/${slug}/customize`)}`} size="lg" className="mt-4 w-full">
                    {t('errors.signInToCart')}
                  </ButtonLink>
                ) : (
                  <Button size="lg" className="mt-4 w-full" onClick={add} disabled={busy}>
                    {busy && <Spinner />}
                    {busy ? (design?.file && backend === 'supabase' ? t('flow.uploading') : t('flow.adding')) : t('customize.addToCart')}
                  </Button>
                )}
                {added && (
                  <div className="rise mt-4" role="status">
                    <Notice tone="success" icon={<CheckCircle2 className="size-4" />}>
                      {t('customize.added')}.{' '}
                      <Link to="/cart" className="font-semibold underline underline-offset-2">
                        {t('customize.goToCart')}
                      </Link>
                    </Notice>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </Container>
  )
}
