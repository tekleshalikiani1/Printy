import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, useRouteError, type RouteObject } from 'react-router-dom'
import { AppLayout } from './AppLayout'
import { RequireRole } from './RequireRole'
import { GAME_ENABLED } from '@/academic/config'
import { gameRoute } from './routes/gameRoute'
import { ButtonLink, Container, EmptyState, PageLoading, Button } from '@/components/ui'
import { useT } from '@/i18n'
import LandingPage from '@/pages/LandingPage'
import CatalogPage from '@/pages/CatalogPage'
import ProductPage from '@/pages/ProductPage'
import ComparePage from '@/pages/ComparePage'
import CustomizePage from '@/pages/CustomizePage'
import CartPage from '@/pages/CartPage'
import CheckoutPage from '@/pages/CheckoutPage'
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import NotFoundPage from '@/pages/NotFoundPage'

// Role areas and rarely used pages load on demand.
const CustomerDashboard = lazy(() => import('@/pages/dashboards/CustomerDashboard'))
const CompanyDashboard = lazy(() => import('@/pages/dashboards/CompanyDashboard'))
const AdminDashboard = lazy(() => import('@/pages/dashboards/AdminDashboard'))
const AiPage = lazy(() => import('@/pages/AiPage'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/PasswordPages').then((m) => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('@/pages/auth/PasswordPages').then((m) => ({ default: m.ResetPasswordPage })))

const L = (el: ReactNode) => <Suspense fallback={<PageLoading />}>{el}</Suspense>

function RouteError() {
  const { t } = useT()
  console.error(useRouteError())
  return (
    <Container className="py-24">
      <EmptyState
        title={t('errors.pageTitle')}
        lead={t('errors.pageLead')}
        action={
          <div className="flex gap-3">
            <Button onClick={() => location.reload()}>{t('errors.reload')}</Button>
            <ButtonLink to="/" variant="secondary">{t('notFound.home')}</ButtonLink>
          </div>
        }
      />
    </Container>
  )
}

const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/catalog', element: <CatalogPage /> },
      { path: '/products/:slug', element: <ProductPage /> },
      { path: '/products/:slug/compare', element: <ComparePage /> },
      { path: '/products/:slug/customize', element: <CustomizePage /> },
      { path: '/ai', element: L(<AiPage />) },
      { path: '/cart', element: <CartPage /> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: L(<ForgotPasswordPage />) },
      { path: '/reset-password', element: L(<ResetPasswordPage />) },
      { path: '/account', element: <RequireRole role="customer">{L(<CustomerDashboard />)}</RequireRole> },
      { path: '/company', element: <RequireRole role="company">{L(<CompanyDashboard />)}</RequireRole> },
      { path: '/admin', element: <RequireRole role="admin">{L(<AdminDashboard />)}</RequireRole> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  ...(GAME_ENABLED ? [gameRoute] : []),
]

export const router = createBrowserRouter(routes)
