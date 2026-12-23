import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { useAction, useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { Button, ErrorNotice, Field, Input, Notice, Spinner, Unavailable } from '@/components/ui'
import { AuthShell } from './AuthShell'
import { emailOk } from './LoginPage'

export function ForgotPasswordPage() {
  const { t } = useT()
  const { backend, resetPassword } = useStore()
  const [email, setEmail] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useAction()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setInvalid(!emailOk(email))
    if (!emailOk(email)) return
    await run(async () => {
      await resetPassword(email)
      setSent(true)
    })
  }

  return (
    <AuthShell title={t('flow.forgotTitle')} lead={t('flow.forgotLead')}>
      {backend === 'demo' ? (
        <Unavailable label={t('flow.sendLink')} reason={t('auth.forgotReason')} block />
      ) : sent ? (
        <Notice tone="success" icon={<CheckCircle2 className="size-4" />}>{t('flow.linkSent')}</Notice>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <Field label={t('auth.email')} error={invalid ? t('checkout.invalidEmail') : undefined}>{(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          <ErrorNotice error={error} />
          <Button type="submit" size="lg" disabled={busy}>
            {busy && <Spinner />}
            {t('flow.sendLink')}
          </Button>
        </form>
      )}
      <p className="mt-8 text-center text-sm">
        <Link to="/login" className="font-semibold text-primary hover:underline">{t('nav.signIn')}</Link>
      </p>
    </AuthShell>
  )
}

/** Target of the recovery email link; Supabase restores the recovery session from the URL. */
export function ResetPasswordPage() {
  const { t } = useT()
  const { backend, updatePassword } = useStore()
  const [pw, setPw] = useState('')
  const [short, setShort] = useState(false)
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setShort(pw.length < 8)
    if (pw.length < 8) return
    await run(async () => {
      await updatePassword(pw)
      setDone(true)
    })
  }

  return (
    <AuthShell title={t('flow.resetTitle')} lead={t('flow.resetLead')}>
      {backend === 'demo' ? (
        <Unavailable label={t('flow.savePassword')} reason={t('auth.forgotReason')} block />
      ) : done ? (
        <Notice tone="success" icon={<CheckCircle2 className="size-4" />}>
          {t('flow.passwordSaved')} <Link to="/" className="font-semibold underline">{t('notFound.home')}</Link>
        </Notice>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <Field label={t('flow.newPassword')} hint={t('auth.passwordHint')} error={short ? t('auth.passwordShort') : undefined}>
            {(p) => <Input {...p} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />}
          </Field>
          <ErrorNotice error={error} />
          <Button type="submit" size="lg" disabled={busy}>
            {busy && <Spinner />}
            {t('flow.savePassword')}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
