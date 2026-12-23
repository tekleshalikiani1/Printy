import { ButtonLink, Container, EmptyState } from '@/components/ui'
import { useT } from '@/i18n'

export default function NotFoundPage() {
  const { t } = useT()
  return (
    <Container className="py-24">
      <EmptyState title={t('notFound.title')} lead={t('notFound.lead')} action={<ButtonLink to="/">{t('notFound.home')}</ButtonLink>} />
    </Container>
  )
}
