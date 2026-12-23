// Game end-to-end: every level is actually played with keyboard/mouse input (no test hooks).
import { expect, test, type Page } from '@playwright/test'
import { trackErrors } from './helpers'

const dialogTitle = (page: Page) => page.getByRole('dialog').getByRole('heading')
const score = (page: Page) => page.getByText(/\d+ \/ 700/).first()
const WON = 'დონე გავლილია!'

/** Overlays ignore input for their first 350 ms (so a level-ending key can't skip them). */
const settle = (page: Page) => page.waitForTimeout(400)

async function start(page: Page) {
  await expect(page.getByRole('dialog')).toBeVisible()
  await settle(page)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // level code is lazy-loaded: wait until its scene is on screen before sending input
  await page.waitForFunction(() => !document.querySelector('[role=dialog]') && document.querySelectorAll('main img').length > 0)
  await page.waitForTimeout(150)
}

/** In-page autopilot for the runner: switch lanes away from approaching obstacles. */
async function playL1(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const key = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }))
        const laneOf = (el: HTMLElement) => {
          const l = parseFloat(el.style.left)
          return l < 30 ? 0 : l < 70 ? 1 : 2
        }
        const id = setInterval(() => {
          if (document.querySelector('[role=dialog]')) return clearInterval(id), resolve()
          const pip = [...document.querySelectorAll<HTMLImageElement>('img[alt=Pip]')].pop()?.parentElement
          if (!pip) return
          const lane = laneOf(pip)
          const obs = [...document.querySelectorAll<HTMLElement>('[data-obstacle]')].filter((o) => !o.className.includes('opacity-30')).map((o) => ({ lane: laneOf(o), y: parseFloat(o.style.top) }))
          const danger = (l: number) => obs.some((o) => o.lane === l && o.y > 38 && o.y < 88)
          if (danger(lane)) {
            const to = [lane - 1, lane + 1].find((l) => l >= 0 && l <= 2 && !danger(l))
            if (to !== undefined) key(to < lane ? 'ArrowLeft' : 'ArrowRight')
          }
        }, 40)
      }),
  )
}

async function playL2(page: Page) {
  for (const name of ['სისწრაფე', 'სიმარტივე', 'არჩევანი']) {
    const token = page.locator('[data-idea]', { hasText: name })
    if (!(await token.count())) continue
    await token.click({ force: true }) // tap sets Pip's target
    await expect(token).toHaveCount(0, { timeout: 6000 })
  }
}

async function playL3(page: Page) {
  for (const k of ['1', '1', '1', 'Enter']) await page.keyboard.press(k)
}

async function playL4(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const key = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }))
        key('ArrowDown') // token 1 is in the lower lane
        const id = setInterval(() => {
          if (document.querySelector('[role=dialog]')) return clearInterval(id), resolve()
          const pip = [...document.querySelectorAll<HTMLImageElement>('img[alt=Pip]')].pop()?.parentElement
          const x = parseFloat((pip?.style.left ?? '').replace('calc(', ''))
          if (x > 26 && x < 50) key('ArrowUp') // token 2, upper lane
          if (x > 51) key('ArrowDown') // token 3, lower lane
        }, 30)
      }),
  )
}

async function playL5(page: Page) {
  for (const k of ['1', '2', '3']) await page.keyboard.press(k)
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const id = setInterval(() => {
          if (document.querySelector('[role=dialog]')) return clearInterval(id), resolve()
          window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
        }, 100)
      }),
  )
}

async function playL6(page: Page) {
  await page.keyboard.press('a') // AI Premium on
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const id = setInterval(() => {
          if (document.querySelector('[role=dialog]')) return clearInterval(id), resolve()
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
        }, 200)
      }),
  )
}

async function playL7(page: Page, plan = [10, 12, 3]) {
  for (const [i, n] of plan.entries()) {
    for (let j = 0; j < n; j++) await page.keyboard.press('ArrowRight')
    if (i < 2) await page.keyboard.press('ArrowDown')
  }
  await page.keyboard.press('Enter')
}

const PLAY = [playL1, playL2, playL3, playL4, playL5, playL6, playL7]

async function winLevel(page: Page, n: number) {
  await start(page)
  await PLAY[n - 1](page)
  if (n === 7) {
    await expect(page.getByText('ბიზნეს-მიზნები · 6 თვე')).toBeVisible()
    await expect(page.getByText('1 000')).toBeVisible()
    await page.keyboard.press('Enter')
  }
  await expect(dialogTitle(page), `level ${n}`).toHaveText(WON, { timeout: 25_000 })
}

test.describe('game', () => {
  test('all seven levels in one uninterrupted run → final screen with 700 points', async ({ page }) => {
    test.setTimeout(240_000)
    const errors = trackErrors(page)
    await page.goto('/game')
    await expect(score(page)).toHaveText(/0 \/ 700/)
    const t0 = Date.now()
    const perLevel: number[] = []
    for (let n = 1; n <= 7; n++) {
      const t = Date.now()
      await winLevel(page, n)
      perLevel.push(Math.round((Date.now() - t) / 100) / 10)
      await expect(score(page)).toHaveText(new RegExp(`${n * 100} / 700`))
      await settle(page)
      await page.keyboard.press('Enter') // next
    }
    await expect(page.getByRole('heading', { name: 'იმპერია აშენებულია!' })).toBeVisible()
    await expect(page.getByText('700 / 700').first()).toBeVisible()
    test.info().annotations.push({ type: 'timing', description: `total ${Math.round((Date.now() - t0) / 1000)} s; per level ${perLevel.join(', ')} s` })
    expect(errors).toEqual([])
  })

  test('previous / next navigation', async ({ page }) => {
    await page.goto('/game')
    await expect(page.getByRole('button', { name: 'წინა' })).toBeDisabled()
    await page.getByRole('button', { name: 'შემდეგი' }).click()
    await expect(page.getByRole('dialog')).toContainText('დონე 2 / 7')
    await settle(page)
    await page.keyboard.press('n')
    await expect(page.getByRole('dialog')).toContainText('დონე 3 / 7')
    await page.getByRole('button', { name: 'წინა' }).click()
    await expect(page.getByRole('dialog')).toContainText('დონე 2 / 7')
    await page.getByRole('button', { name: /დონე 7:/ }).click()
    await expect(page.getByRole('button', { name: 'შემდეგი' })).toBeDisabled() // level 7 not completed yet
  })

  test('duplicate points are prevented; a failed level can be retried', async ({ page }) => {
    await page.goto('/game')
    await page.getByRole('button', { name: /დონე 3:/ }).click()
    await winLevel(page, 3)
    await expect(score(page)).toHaveText(/100 \/ 700/)
    await settle(page)
    await page.getByRole('button', { name: 'თავიდან ცდა' }).click()
    await page.waitForTimeout(300)
    await playL3(page)
    await expect(dialogTitle(page)).toHaveText(WON)
    await expect(page.getByText('ქულა უკვე ჩათვლილია')).toBeVisible()
    await expect(score(page)).toHaveText(/100 \/ 700/)

    await page.getByRole('button', { name: /დონე 7:/ }).click()
    await start(page)
    await playL7(page, [12, 10, 3]) // wrong split
    await expect(dialogTitle(page)).toHaveText('ვერ მოხერხდა')
    await expect(score(page)).toHaveText(/100 \/ 700/)
    await settle(page)
    await page.keyboard.press('Enter') // retry
    await page.waitForTimeout(200)
    await playL7(page)
    await page.keyboard.press('Enter')
    await expect(dialogTitle(page)).toHaveText(WON)
    await expect(score(page)).toHaveText(/200 \/ 700/)
  })

  test('guest progress persists after refresh; restart clears it', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'სტუმრის რეჟიმი' }).first().click() // guest mode, no registration
    await expect(page).toHaveURL(/\/catalog/)
    await page.goto('/game')
    await page.getByRole('button', { name: /დონე 3:/ }).click()
    await winLevel(page, 3)
    await page.reload()
    await expect(score(page)).toHaveText(/100 \/ 700/)
    await expect(page.getByText('პროგრესი ინახება ამ ბრაუზერში')).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('printy-game:v2'))).toBe('{"completed":[3]}')

    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'თავიდან დაწყება' }).click()
    await expect(score(page)).toHaveText(/0 \/ 700/)
    await page.reload()
    await expect(score(page)).toHaveText(/0 \/ 700/)
  })
})
