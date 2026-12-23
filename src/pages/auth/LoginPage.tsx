import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, ShieldCheck, UserRound } from 'lucide-react'
import { useAction, useStore, type Role, type Session } from '@/lib/store'
import { useT } from '@/i18n'
import { Button, ErrorNotice, Field, Input, Notice, Spinner, Unavailable } from '@/components/ui'
import { dashboardPath } from '@/app/AppLayout'
import { AuthShell } from './AuthShell'
import { safeNext } from '@shared/safeNext'

export const demoSessions: Record<Role, Session> = {
  customer: { userId: 'demo-customer', role: 'customer', name: 'Nino', email: 'customer@printy.demo', accountType: 'personal' },
  company: { userId: 'demo-printer', role: 'company', name: 'Demo Print House A', email: 'printer@printy.demo', companyId: 'demo-a' },
  admin: { userId: 'demo-admin', role: 'admin', name: 'Admin', email: 'admin@printy.demo' },
}

export const emailOk = (v: string) => /^\S+@\S+\.\S+$/.test(v)
export { safeNext } from '@shared/safeNext'

export default function LoginPage() {
  const { t } = useT()
  const { backend, signIn, signInDemo, refresh } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const { busy, error, run } = useAction()
  const demo = backend === 'demo'

  const goTo = (role: Role) => navigate(safeNext(next, dashboardPath[role]))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (!emailOk(email)) errs.email = t('checkout.invalidEmail')
    if (password.length < 8) errs.password = t('auth.passwordShort')
    setErrors(errs)
    if (Object.keys(errs).length) return
    if (demo) {
      signInDemo({ userId: email.toLowerCase(), role: 'customer', name: email.split('@')[0], email, accountType: 'personal' })
      return goTo('customer')
    }
    await run(async () => {
      await signIn(email, password)
      await refresh(['session'])
      navigate(safeNext(next, '/'))
    })
  }

  return (
    <AuthShell title={t('auth.loginTitle')} lead={t('auth.loginLead')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <Field label={t('auth.email')} error={errors.email}>{(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label={t('auth.password')} error={errors.password}>{(p) => <Input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}</Field>
        <ErrorNotice error={error} />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy && <Spinner />}
          {t('auth.submit')}
        </Button>
        {demo ? (
          <Unavailable label={t('auth.forgot')} reason={t('auth.forgotReason')} size="sm" />
        ) : (
          <Link to="/forgot-password" className="text-center text-sm font-medium text-primary hover:underline">
            {t('auth.forgot')}
          </Link>
        )}
      </form>

      <div className="my-8 flex items-center gap-3 text-sm text-ink-2">
        <span className="h-px flex-1 bg-line" />
        {t('auth.or')}
        <span className="h-px flex-1 bg-line" />
      </div>
      <Unavailable label={t('auth.google')} reason={t('auth.googleReason')} block />

      {demo && (
        <section aria-labelledby="demo-title" className="mt-10 rounded-2xl bg-surface p-5 ring-1 ring-line">
          <h2 id="demo-title" className="text-[15px] font-semibold">{t('auth.demoTitle')}</h2>
          <div className="mt-2">
            <Notice>{t('auth.demoLead')}</Notice>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {(
              [
                ['customer', UserRound, t('auth.asCustomer')],
                ['company', Building2, t('auth.asCompany')],
                ['admin', ShieldCheck, t('auth.asAdmin')],
              ] as const
            ).map(([role, Icon, label]) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  signInDemo(demoSessions[role])
                  goTo(role)
                }}
                className="flex flex-col items-center gap-2 rounded-xl px-2 py-4 text-[13.5px] font-medium ring-1 ring-inset ring-line transition-colors hover:bg-primary-soft hover:text-primary-hover hover:ring-primary/40"
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-center text-sm text-ink-2">
        {t('auth.noAccount')}{' '}
        <Link to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary hover:underline">
          {t('auth.register')}
        </Link>
      </p>
    </AuthShell>
  )
}
