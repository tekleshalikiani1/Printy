// Cross-cutting checks: mobile layout, broken links, console errors, accessibility (axe).
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'
import { demoLogin, expectNoHorizontalScroll, trackErrors } from './helpers'

const PUBLIC = ['/', '/catalog', '/products/poster', '/products/poster/compare', '/products/poster/customize', '/ai', '/cart', '/checkout', '/login', '/register', '/forgot-password', '/game']
const ROLE: [string, 'მომხმარებელი' | 'სტამბა' | 'ადმინისტრატორი'][] = [['/account', 'მომხმარებელი'], ['/company', 'სტამბა'], ['/admin', 'ადმინისტრატორი']]
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

test('@mobile no horizontal scrolling and no console errors on every screen', async ({ page }) => {
  const errors = trackErrors(page)
  for (const path of PUBLIC) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expectNoHorizontalScroll(page)
  }
  for (const [path, role] of ROLE) {
    await demoLogin(page, role)
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expectNoHorizontalScroll(page)
  }
  expect(errors).toEqual([])
})

test('no broken internal links', async ({ page }) => {
  const seen = new Set<string>()
  const queue = ['/']
  const broken: string[] = []
  await demoLogin(page, 'მომხმარებელი') // so account links resolve
  while (queue.length && seen.size < 60) {
    const path = queue.shift()!
    if (seen.has(path)) continue
    seen.add(path)
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    if (await page.getByRole('heading', { name: 'გვერდი ვერ მოიძებნა' }).count()) broken.push(path)
    const hrefs = await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')!))
    for (const h of hrefs) {
      const clean = h.split('#')[0] || '/'
      if (!seen.has(clean) && !clean.startsWith('/assets')) queue.push(clean)
    }
  }
  expect(seen.size).toBeGreaterThan(15)
  expect(broken).toEqual([])
})

test('accessibility: no WCAG 2 A/AA violations (axe-core)', async ({ page }) => {
  const results: Record<string, string[]> = {}
  const scan = async (label: string) => {
    await page.addScriptTag({ path: axePath })
    const v = await page.evaluate(async () => {
      // @ts-expect-error injected global
      const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })
      return r.violations.map((x: { id: string; nodes: unknown[] }) => `${x.id} (${x.nodes.length})`)
    })
    if (v.length) results[label] = v
  }
  for (const path of PUBLIC) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await scan(path)
  }
  for (const [path, role] of ROLE) {
    await demoLogin(page, role)
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await scan(path)
  }
  // a game level while playing
  await page.goto('/game')
  await page.waitForTimeout(400)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(800)
  await scan('/game (level 1 playing)')
  expect(results).toEqual({})
})

test('custom 404 page for unknown routes', async ({ page }) => {
  await page.goto('/this-does-not-exist')
  await expect(page.getByRole('heading', { name: 'გვერდი ვერ მოიძებნა' })).toBeVisible()
})
