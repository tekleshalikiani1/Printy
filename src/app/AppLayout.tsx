import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, ShoppingBag, UserRound, X } from 'lucide-react'
import { useStore, type Role } from '@/lib/store'
import { setLang, useT } from '@/i18n'
import { Container, Logo, cx } from '@/components/ui'
import { ACADEMIC_MODE, GAME_ENABLED } from '@/academic/config'
import { AcademicBar } from '@/academic/Academic'

export const dashboardPath: Record<Role, string> = { customer: '/account', company: '/company', admin: '/admin' }

function LangSwitch() {
  const { lang, t } = useT()
  return (
    <div role="group" aria-label={t('nav.language')} className="inline-flex rounded-full bg-sand p-0.5 text-[12.5px] font-semibold">
      {(['ka', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={cx('h-7 rounded-full px-2.5 uppercase transition-colors', lang === l ? 'bg-surface text-ink shadow-sm' : 'text-ink-2 hover:text-ink')}
        >
          {l === 'ka' ? 'ქარ' : 'EN'}
        </button>
      ))}
    </div>
  )
}

function Header() {
  const { t } = useT()
  const { session, cart, signOut } = useStore()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => setOpen(false), [location.pathname, location.hash])

  const links = [
    { to: '/catalog', label: t('nav.catalog') },
    { to: '/#how', label: t('nav.how') },
    { to: '/#printers', label: t('nav.printers') },
    ...(GAME_ENABLED && ACADEMIC_MODE ? [{ to: '/game', label: t('nav.game') }] : []),
  ]
  const areaLabel = session ? { customer: t('nav.account'), company: t('nav.companyArea'), admin: t('nav.adminArea') }[session.role] : ''
  const out = () => {
    signOut()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg">
      <Container className="flex h-16 items-center gap-6">
        <Link to="/" aria-label="Printy" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => cx('rounded-full px-3 py-2 text-[14.5px] transition-colors hover:text-ink', isActive && !l.to.includes('#') ? 'text-ink font-medium' : 'text-ink-2')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <LangSwitch />
          </div>
          <Link to="/cart" className="relative grid size-10 place-items-center rounded-full hover:bg-sand" aria-label={`${t('nav.cart')} (${cart.length})`}>
            <ShoppingBag className="size-5" aria-hidden />
            {cart.length > 0 && (
              <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-[18px] text-white tabular-nums">{cart.length}</span>
            )}
          </Link>
          {session ? (
            <div className="hidden items-center gap-1 md:flex">
              <Link to={dashboardPath[session.role]} className="inline-flex h-10 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-sm hover:bg-sand">
                <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-[12px] font-semibold text-primary-hover">{session.name.slice(0, 1).toUpperCase()}</span>
                {areaLabel}
              </Link>
              <button type="button" onClick={out} className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-sand hover:text-ink" aria-label={t('nav.signOut')} title={t('nav.signOut')}>
                <LogOut className="size-[18px]" aria-hidden />
              </button>
            </div>
          ) : (
            <Link to="/login" className="hidden h-10 items-center gap-2 rounded-full px-4 text-sm font-medium ring-1 ring-inset ring-line hover:ring-ink/30 md:inline-flex">
              <UserRound className="size-4" aria-hidden />
              {t('nav.signIn')}
            </Link>
          )}
          <button type="button" className="grid size-10 place-items-center rounded-full hover:bg-sand md:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? t('nav.close') : t('nav.menu')} onClick={() => setOpen((o) => !o)}>
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </Container>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-bg md:hidden">
          <Container className="flex flex-col gap-1 py-4">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="rounded-xl px-3 py-3 text-[17px] hover:bg-sand">
                {l.label}
              </Link>
            ))}
            <div className="my-2 border-t border-line" />
            {session ? (
              <>
                <Link to={dashboardPath[session.role]} className="rounded-xl px-3 py-3 text-[17px] hover:bg-sand">
                  {areaLabel}
                </Link>
                <button type="button" onClick={out} className="rounded-xl px-3 py-3 text-left text-[17px] text-ink-2 hover:bg-sand">
                  {t('nav.signOut')}
                </button>
              </>
            ) : (
              <Link to="/login" className="rounded-xl px-3 py-3 text-[17px] hover:bg-sand">
                {t('nav.signIn')}
              </Link>
            )}
            <div className="px-3 pt-3">
              <LangSwitch />
            </div>
          </Container>
        </nav>
      )}
    </header>
  )
}

function Footer() {
  const { t } = useT()
  return (
    <footer className="mt-24 border-t border-line">
      <Container className="grid gap-10 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 font-medium">{t('brand.slogan')}</p>
          <p className="mt-2 max-w-xs text-sm text-ink-2">{t('footer.about')}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold">{t('footer.product')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-2">
            <li><Link className="hover:text-ink" to="/catalog">{t('nav.catalog')}</Link></li>
            <li><Link className="hover:text-ink" to="/products/poster/compare">{t('landing.ctaCompare')}</Link></li>
            <li><Link className="hover:text-ink" to="/cart">{t('nav.cart')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">{t('footer.company')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-2">
            <li><Link className="hover:text-ink" to="/#how">{t('nav.how')}</Link></li>
            <li><Link className="hover:text-ink" to="/register?type=company">{t('landing.printersCta')}</Link></li>
            {GAME_ENABLED && <li><Link className="hover:text-ink" to="/game">{t('nav.game')}</Link></li>}
          </ul>
        </div>
      </Container>
      <Container className="flex flex-col gap-2 border-t border-line py-6 text-[13px] text-ink-2 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} {t('footer.rights')}</p>
        <p>{t('common.demoNotice')}</p>
      </Container>
    </footer>
  )
}

function HashScroll() {
  const { hash, pathname } = useLocation()
  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash, pathname])
  return null
}

export function AppLayout() {
  const { t } = useT()
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        {t('nav.skip')}
      </a>
      {ACADEMIC_MODE && <AcademicBar />}
      <Header />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
      <HashScroll />
    </div>
  )
}
