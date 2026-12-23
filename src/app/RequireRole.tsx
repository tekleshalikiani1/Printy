// UX guard only. The real boundary is Supabase RLS (ARCHITECTURE.md §2.4).
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useStore, type Role } from '@/lib/store'
import { useT } from '@/i18n'
import { ButtonLink, Container, EmptyState, PageLoading } from '@/components/ui'

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { session, ready } = useStore()
  const { t } = useT()
  const location = useLocation()
  if (!ready) return <PageLoading />
  if (!session) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  if (session.role !== role)
    return (
      <Container className="py-20">
        <EmptyState
          art={<ShieldAlert className="mx-auto size-10 text-ink-2" aria-hidden />}
          title={t('guard.title')}
          lead={t('guard.lead', { role: t(`roles.${role}`) })}
          action={<ButtonLink to={`/login?next=${encodeURIComponent(location.pathname)}`}>{t('guard.switch')}</ButtonLink>}
        />
      </Container>
    )
  return <>{children}</>
}
