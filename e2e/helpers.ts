import { expect, type Page } from '@playwright/test'

export type DemoRole = 'მომხმარებელი' | 'სტამბა' | 'ადმინისტრატორი'

/** Demo-mode sign-in via the labelled demo-account buttons (no real auth in demo builds). */
export async function demoLogin(page: Page, role: DemoRole, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : '/login')
  await page.getByRole('region', { name: 'დემო ანგარიშები' }).getByRole('button', { name: role, exact: true }).click()
}

/** Formats tetri exactly like the app (same browser Intl). */
export async function gel(page: Page, tetri: number) {
  return page.evaluate((t) => new Intl.NumberFormat('ka-GE', { style: 'currency', currency: 'GEL', currencyDisplay: 'narrowSymbol', minimumFractionDigits: t % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(t / 100), tetri)
}

export async function signOut(page: Page) {
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('printy-demo:v2') ?? '{}')
    s.session = null
    localStorage.setItem('printy-demo:v2', JSON.stringify(s))
  })
}

/** Collects console errors and uncaught exceptions for the page's lifetime. */
export function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  return errors
}

export async function expectNoHorizontalScroll(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
  expect(sw, `page is ${sw}px wide in a ${cw}px viewport`).toBeLessThanOrEqual(cw + 1)
}
