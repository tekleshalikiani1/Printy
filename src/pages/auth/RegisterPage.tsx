import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { categories, type CategoryId } from '@/data/catalog'
import { useAction, useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { CheckCircle2 } from 'lucide-react'
import { Button, Choice, ErrorNotice, Field, Input, Notice, Spinner, cx } from '@/components/ui'
import { AuthShell } from './AuthShell'
import { safeNext } from './LoginPage'

type AccountType = 'personal' | 'business' | 'company'

export default function RegisterPage() {
  const { t, pick } = useT()
  const { session, backend, signInDemo, signUp, applyCompany } = useStore()
  const { busy, error, run } = useAction()
  const [confirm, setConfirm] = useState(false)
  // a signed-in customer only needs the company part of the form
  const applyOnly = !!session && !session.guest && session.role === 'customer'
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [type, setType] = useState<AccountType>(params.get('type') === 'company' || (session?.role === 'customer' && !session.guest && params.get('type') !== 'personal') ? 'company' : 'personal')
  const [f, setF] = useState({ name: '', email: '', password: '', businessName: '', taxId: '', companyName: '', city: '' })
  const [cats, setCats] = useState<CategoryId[]>([])
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!applyOnly) {
      if (!f.name.trim()) errs.name = t('common.required')
      if (!/^\S+@\S+\.\S+$/.test(f.email)) errs.email = t('checkout.invalidEmail')
      if (f.password.length < 8) errs.password = t('auth.passwordShort')
    }
    if (type === 'business' && !f.businessName.trim()) errs.businessName = t('common.required')
    if (type === 'company') {
      if (!f.companyName.trim()) errs.companyName = t('common.required')
      if (!f.city.trim()) errs.city = t('common.required')
      if (!cats.length) errs.cats = t('auth.pickCategory')
    }
    if (!terms) errs.terms = t('auth.termsRequired')
    setErrors(errs)
    if (Object.keys(errs).length) return

    const company = async () => {
      await applyCompany({ ka: f.companyName.trim(), en: f.companyName.trim() }, { ka: f.city.trim(), en: f.city.trim() }, cats)
      navigate('/company')
    }
    if (applyOnly) return void run(company)
    if (backend === 'demo') {
      if (type === 'company') {
        const companyId = await applyCompany({ ka: f.companyName.trim(), en: f.companyName.trim() }, { ka: f.city.trim(), en: f.city.trim() }, cats)
        signInDemo({ userId: f.email.toLowerCase(), role: 'company', name: f.name, email: f.email, companyId })
        return navigate('/company')
      }
      signInDemo({ userId: f.email.toLowerCase(), role: 'customer', name: f.name, email: f.email, accountType: type })
      return navigate(safeNext(next, '/account'))
    }
    await run(async () => {
      const r = await signUp(f.email, f.password, { display_name: f.name.trim(), account_type: type === 'business' ? 'business' : 'personal', business_name: f.businessName.trim() || undefined, locale: document.documentElement.lang })
      if (r.needsConfirmation) return setConfirm(true)
      if (type === 'company') return company()
      navigate(safeNext(next, '/account'))
    })
  }

  if (confirm)
    return (
      <AuthShell title={t('auth.registerTitle')} lead={t('auth.registerLead')}>
        <Notice tone="success" icon={<CheckCircle2 className="size-4" />}>{t('flow.confirmEmail')}</Notice>
      </AuthShell>
    )

  return (
    <AuthShell title={applyOnly ? t('flow.applyTitle') : t('auth.registerTitle')} lead={applyOnly ? t('flow.applyLead') : t('auth.registerLead')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {!applyOnly && (<><Choice
          legend={t('auth.type')}
          name="acct"
          value={type}
          options={[
            { value: 'personal', label: t('auth.personal') },
            { value: 'business', label: t('auth.business') },
            { value: 'company', label: t('auth.company') },
          ]}
          onChange={setType}
        />
        <Field label={t('auth.fullName')} error={errors.name}>{(p) => <Input {...p} autoComplete="name" value={f.name} onChange={set('name')} />}</Field>
        <Field label={t('auth.email')} error={errors.email}>{(p) => <Input {...p} type="email" autoComplete="email" value={f.email} onChange={set('email')} />}</Field>
        <Field label={t('auth.password')} hint={t('auth.passwordHint')} error={errors.password}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" value={f.password} onChange={set('password')} />}
        </Field></>)}

        {type === 'business' && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t('auth.businessName')} error={errors.businessName}>{(p) => <Input {...p} autoComplete="organization" value={f.businessName} onChange={set('businessName')} />}</Field>
            <Field label={t('auth.taxId')}>{(p) => <Input {...p} inputMode="numeric" value={f.taxId} onChange={set('taxId')} />}</Field>
          </div>
        )}

        {type === 'company' && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('auth.companyName')} error={errors.companyName}>{(p) => <Input {...p} autoComplete="organization" value={f.companyName} onChange={set('companyName')} />}</Field>
              <Field label={t('auth.companyCity')} error={errors.city}>{(p) => <Input {...p} autoComplete="address-level2" value={f.city} onChange={set('city')} />}</Field>
            </div>
            <fieldset aria-describedby={errors.cats ? 'cats-err' : undefined}>
              <legend className="mb-2 text-sm font-medium">{t('auth.companyCategories')}</legend>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const on = cats.includes(c.id)
                  return (
                    <label key={c.id} className="cursor-pointer">
                      <input type="checkbox" className="peer sr-only" checked={on} onChange={() => setCats((s) => (on ? s.filter((x) => x !== c.id) : [...s, c.id]))} />
                      <span className={cx('inline-flex h-9 items-center rounded-full px-3.5 text-[13.5px] ring-1 ring-inset transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary', on ? 'bg-primary text-white ring-primary' : 'bg-surface ring-line hover:ring-ink/30')}>
                        {pick(c.name)}
                      </span>
                    </label>
                  )
                })}
              </div>
              {errors.cats && <p id="cats-err" className="mt-1.5 text-[13px] text-danger">{errors.cats}</p>}
            </fieldset>
          </>
        )}

        <div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 size-[18px] shrink-0 accent-primary" aria-invalid={errors.terms ? true : undefined} aria-describedby={errors.terms ? 'terms-err' : undefined} />
            <span className="text-ink-2">{t('auth.terms')}</span>
          </label>
          {errors.terms && <p id="terms-err" className="mt-1.5 text-[13px] text-danger">{errors.terms}</p>}
        </div>

        <ErrorNotice error={error} />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy && <Spinner />}
          {type === 'company' ? t('auth.apply') : t('auth.create')}
        </Button>
        {backend === 'demo' && <Notice>{t('auth.demoRegister')}</Notice>}
      </form>
      <p className="mt-8 text-center text-sm text-ink-2">
        {t('auth.haveAccount')}{' '}
        <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary hover:underline">
          {t('nav.signIn')}
        </Link>
      </p>
    </AuthShell>
  )
}
