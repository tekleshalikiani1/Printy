import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FlaskConical, Sparkles } from 'lucide-react'
import { demoProvider, validateDesignRequest, type DesignStyle, type GeneratedDesign } from '@shared/ai'
import { products, productBySlug } from '@/data/catalog'
import { useAction, useStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { useT } from '@/i18n'
import { Button, Choice, Container, CropTile, EmptyState, ErrorNotice, Field, Notice, PageHeader, Select, Spinner } from '@/components/ui'
import { AI_DESIGN_KEY } from './CustomizePage'

const toDataUrl = (d: GeneratedDesign) => (d.mime === 'image/svg+xml' ? `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(d.data)))}` : `data:${d.mime};base64,${d.data}`)

function printMm(slug: string): [number, number] {
  for (const g of productBySlug(slug)?.options ?? []) if (g.values[0].printMm) return g.values[0].printMm
  return [300, 400]
}

export default function AiPage() {
  const { t, pick } = useT()
  const { session } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [slug, setSlug] = useState(productBySlug(params.get('product') ?? '')?.slug ?? 'poster')
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState<DesignStyle>('geo')
  const [results, setResults] = useState<GeneratedDesign[]>([])
  const [demo, setDemo] = useState(true)
  const { busy, error, run, setError } = useAction()

  const generate = (e: FormEvent) => {
    e.preventDefault()
    const [w, h] = printMm(slug)
    const req = { prompt: prompt.trim(), style, widthMm: w, heightMm: h, count: 4 }
    const invalid = validateDesignRequest(req)
    if (invalid) return setError(invalid.startsWith('ai.') ? `errors.${invalid}` : invalid)
    run(async () => {
      // Server-side function when Supabase is configured and the user is signed in; otherwise the local demo provider.
      if (supabase && session && !session.guest) {
        const { data, error: fnError } = await supabase.functions.invoke('ai-generate', { body: req })
        if (fnError) throw new Error(fnError.message)
        setDemo(Boolean(data.demo))
        setResults(data.designs)
      } else {
        setDemo(true)
        setResults(await demoProvider.generate(req))
      }
    })
  }

  const use = (d: GeneratedDesign, i: number) => {
    sessionStorage.setItem(AI_DESIGN_KEY, JSON.stringify({ fileName: `printy-ai-${slug}-${i + 1}.svg`, dataUrl: toDataUrl(d), widthPx: d.widthPx, heightPx: d.heightPx }))
    navigate(`/products/${slug}/customize`)
  }

  const errorKey = error === 'errors.ai.promptShort' ? 'ai.promptShort' : error === 'errors.ai.promptLong' ? 'ai.promptLong' : null

  return (
    <Container>
      <PageHeader title={t('ai.title')} lead={t('ai.lead')} />
      {demo && (
        <div className="mb-8">
          <Notice tone="warning" icon={<FlaskConical className="size-4" />}>{t('ai.demoBanner')} {t('ai.premium')}</Notice>
        </div>
      )}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[380px_1fr] lg:gap-14">
        <form onSubmit={generate} noValidate className="flex min-w-0 flex-col gap-6 rounded-2xl bg-surface p-6 ring-1 ring-line lg:self-start">
          <Field label={t('ai.product')}>
            {(p) => (
              <Select {...p} value={slug} onChange={(e) => setSlug(e.target.value)}>
                {products.map((pr) => (
                  <option key={pr.slug} value={pr.slug}>{pick(pr.name)}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('ai.prompt')} hint={t('ai.promptHint')} error={errorKey ? t(errorKey) : undefined}>
            {(p) => <textarea {...p} rows={4} maxLength={500} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full rounded-xl bg-surface px-3.5 py-3 text-[15px] ring-1 ring-inset ring-line placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-primary aria-[invalid=true]:ring-danger" />}
          </Field>
          <Choice legend={t('ai.style')} name="style" value={style} onChange={setStyle} options={[{ value: 'geo', label: t('ai.styleGeo') }, { value: 'soft', label: t('ai.styleSoft') }, { value: 'bold', label: t('ai.styleBold') }]} />
          {!errorKey && <ErrorNotice error={error} />}
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? <Spinner /> : <Sparkles className="size-[18px]" aria-hidden />}
            {busy ? t('ai.generating') : t('ai.generate')}
          </Button>
        </form>

        <section aria-labelledby="ai-results" aria-busy={busy} className="min-w-0">
          <h2 id="ai-results" className="mb-4 text-xl">{t('ai.results')}</h2>
          {results.length === 0 ? (
            <EmptyState title={t('ai.empty')} />
          ) : (
            <ul className="grid grid-cols-2 gap-4">
              {results.map((d, i) => (
                <li key={i} className="rise" style={{ animationDelay: `${i * 60}ms` }}>
                  <CropTile tone="white" className="grid aspect-square place-items-center p-6 ring-1 ring-line">
                    <img src={toDataUrl(d)} alt={t('ai.variant', { n: i + 1 })} className="max-h-full max-w-full shadow-card" />
                  </CropTile>
                  <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => use(d, i)}>
                    {t('ai.use')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Container>
  )
}
