// Marketplace end-to-end flows on the demo-mode production build (Georgian UI).
import { expect, test } from '@playwright/test'
import { demoLogin, gel, trackErrors } from './helpers'

test.describe('registration and login', () => {
  test('registration validates input, then creates a customer account', async ({ page }) => {
    await page.goto('/register')
    await page.getByRole('button', { name: 'ანგარიშის შექმნა' }).click()
    await expect(page.getByText('სავალდებულო ველი')).toBeVisible()
    await expect(page.getByText('შეიყვანე სწორი ელფოსტა')).toBeVisible()
    await expect(page.getByText('პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს')).toBeVisible()
    await expect(page.getByText('გასაგრძელებლად პირობებს უნდა დაეთანხმო')).toBeVisible()

    await page.getByLabel('სახელი და გვარი').fill('Test Customer')
    await page.getByLabel('ელფოსტა').fill('test.customer@example.test')
    await page.getByLabel('პაროლი').fill('short')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'ანგარიშის შექმნა' }).click()
    await expect(page.getByText('პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს')).toBeVisible()
    await page.getByLabel('პაროლი').fill('long-enough-pass')
    await page.getByRole('button', { name: 'ანგარიშის შექმნა' }).click()
    await expect(page).toHaveURL(/\/account$/)
    await expect(page.getByRole('heading', { name: 'გამარჯობა, Test Customer' })).toBeVisible()
  })

  test('printer registration creates a pending company that an admin can approve', async ({ page }) => {
    await page.goto('/register?type=company')
    await page.getByLabel('სახელი და გვარი').fill('Test Owner')
    await page.getByLabel('ელფოსტა').fill('owner@example.test')
    await page.getByLabel('პაროლი').fill('long-enough-pass')
    await page.getByRole('button', { name: 'განაცხადის გაგზავნა' }).click()
    await expect(page.getByText('აირჩიე ერთი კატეგორია მაინც')).toBeVisible()
    await page.getByLabel('სტამბის სახელი').fill('Test Print Co 1')
    await page.getByLabel('ქალაქი').fill('თბილისი')
    await page.getByText('პოსტერები', { exact: true }).click()
    await page.getByRole('checkbox', { name: /ვეთანხმები/ }).check()
    await page.getByRole('button', { name: 'განაცხადის გაგზავნა' }).click()
    await expect(page).toHaveURL(/\/company$/)
    await expect(page.getByText('განაცხადი განხილვაშია')).toBeVisible()

    await demoLogin(page, 'ადმინისტრატორი')
    const row = page.getByRole('row', { name: /Test Print Co 1/ })
    await expect(row.getByText('განხილვაში')).toBeVisible()
    await row.getByRole('button', { name: 'დამტკიცება' }).click()
    await expect(row.getByText('დამტკიცებული')).toBeVisible()
  })

  test('login validates input and routes each demo role to its area', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('ელფოსტა').fill('not-an-email')
    await page.getByLabel('პაროლი').fill('123')
    await page.getByRole('button', { name: 'შესვლა', exact: true }).first().click()
    await expect(page.getByText('შეიყვანე სწორი ელფოსტა')).toBeVisible()
    for (const [role, url] of [['მომხმარებელი', /\/account$/], ['სტამბა', /\/company$/], ['ადმინისტრატორი', /\/admin$/]] as const) {
      await demoLogin(page, role)
      await expect(page).toHaveURL(url)
    }
  })
})

test.describe('role-based access and unauthorized access prevention', () => {
  test('signed-out users are sent to login with a return path', async ({ page }) => {
    for (const path of ['/account', '/company', '/admin']) {
      await page.goto(path)
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/\//g, '\\/')}`))
    }
  })
  test('wrong role sees the role guard, not the dashboard', async ({ page }) => {
    await demoLogin(page, 'მომხმარებელი')
    for (const path of ['/admin', '/company']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: 'ეს გვერდი სხვა როლისთვისაა' })).toBeVisible()
    }
    await demoLogin(page, 'სტამბა')
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: 'ეს გვერდი სხვა როლისთვისაა' })).toBeVisible()
  })
  test('login ?next= cannot redirect to another site', async ({ page }) => {
    await demoLogin(page, 'მომხმარებელი', '//example.com/phish')
    await page.waitForLoadState()
    expect(new URL(page.url()).host).toBe('localhost:4173')
  })
})

test.describe('browsing, customization, cart and orders', () => {
  test('catalog filter and sort', async ({ page }) => {
    await page.goto('/catalog')
    await page.getByRole('button', { name: 'ფინჯნები' }).click()
    await expect(page.getByText('1 პროდუქტი')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'კერამიკული ფინჯანი' })).toBeVisible()
    await page.getByRole('button', { name: 'ყველა' }).click()
    await expect(page.getByText('8 პროდუქტი')).toBeVisible()
    await page.getByLabel('დალაგება').selectOption('price')
    await expect(page).toHaveURL(/sort=price/)
  })

  test('product page and printer comparison', async ({ page }) => {
    await page.goto('/products/poster')
    await expect(page.getByRole('heading', { name: 'პოსტერი', level: 1 })).toBeVisible()
    await page.getByRole('link', { name: /შეადარე 4 სტამბა/ }).click()
    await expect(page.getByRole('heading', { name: 'სტამბების შედარება' })).toBeVisible()
    await expect(page.getByRole('row')).toHaveCount(5) // header + 4 approved demo printers (pending E hidden)
    await expect(page.getByText('დემო სტამბა E')).toHaveCount(0)
  })

  test('customization price, cart totals and order creation (awaiting payment)', async ({ page }) => {
    const errors = trackErrors(page)
    await demoLogin(page, 'მომხმარებელი')
    // Demo Print House A poster: base 2400 × A2 1.6 = 3840; qty 10 → −5% → 3648 each → 36 480
    await page.goto('/products/poster/customize?offering=demo-a%3Aposter&qty=10&size=a2')
    await expect(page.getByText(await gel(page, 36480), { exact: true })).toBeVisible()
    await page.locator('#file').setInputFiles({ name: 'small.png', mimeType: 'image/png', buffer: tinyPng })
    await expect(page.getByText(/დაბალი რეზოლუცია/)).toBeVisible() // 8×8 px at A2 → warning, not a block
    await page.getByRole('button', { name: 'კალათაში დამატება' }).click()
    await expect(page.getByText('დაემატა კალათაში')).toBeVisible()

    // second printer → split order
    await page.goto('/products/mug/customize?offering=demo-b%3Amug')
    await page.getByRole('button', { name: 'კალათაში დამატება' }).click()
    await page.goto('/cart')
    await expect(page.getByText('შეკვეთა სტამბების მიხედვით გაიყოფა', { exact: false })).toBeVisible()
    await expect(page.getByText(await gel(page, 36480 + 2200), { exact: true })).toBeVisible()

    await page.getByRole('link', { name: 'გაფორმება' }).click()
    await page.getByRole('button', { name: 'შეკვეთის გაგზავნა' }).click()
    await expect(page.getByText('შეიყვანე ტელეფონის ნომერი')).toBeVisible()
    await page.getByLabel('ტელეფონი').fill('555 12 34 56')
    await page.getByLabel('მიწოდების მისამართი').fill('Tbilisi, Test street 1')
    await page.getByRole('button', { name: 'შეკვეთის გაგზავნა' }).click()
    await expect(page).toHaveURL(/\/account\?placed=2/)
    await expect(page.getByText('გადახდის მოლოდინში').first()).toBeVisible()
    await expect(page.getByText('გადახდილი')).toHaveCount(0) // never marked paid without a provider
    expect(errors).toEqual([])
  })

  test('printing company order management and commission', async ({ page }) => {
    await demoLogin(page, 'მომხმარებელი')
    await page.goto('/products/poster/customize?offering=demo-a%3Aposter&qty=10&size=a2')
    await page.getByRole('button', { name: 'კალათაში დამატება' }).click()
    await page.goto('/checkout')
    await page.getByLabel('ტელეფონი').fill('555 12 34 56')
    await page.getByLabel('მიწოდების მისამართი').fill('Tbilisi, Test street 1')
    await page.getByRole('button', { name: 'შეკვეთის გაგზავნა' }).click()
    await expect(page).toHaveURL(/placed=1/)

    // printer cannot accept before payment
    await demoLogin(page, 'სტამბა')
    await expect(page.getByText('გადახდის დადასტურების შემდეგ შეძლებ მიღებას.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'მიღება', exact: true })).toHaveCount(0)

    await demoLogin(page, 'ადმინისტრატორი')
    await page.getByRole('tab', { name: /შეკვეთები/ }).click()
    await page.getByRole('button', { name: 'ოფლაინ გადახდის დადასტურება' }).click()

    await demoLogin(page, 'სტამბა')
    for (const label of ['მიღება', 'მზადაა', 'გაგზავნა']) await page.getByRole('button', { name: label, exact: true }).click()

    await demoLogin(page, 'მომხმარებელი')
    await page.getByRole('button', { name: 'მიღების დადასტურება' }).click()
    await expect(page.getByText('დასრულებული').first()).toBeVisible()

    await demoLogin(page, 'სტამბა')
    await page.getByRole('tab', { name: 'შემოსავალი' }).click()
    // 15 % of 36 480 = 5 472
    await expect(page.getByText(`− ${await gel(page, 5472)}`).first()).toBeVisible()
    await expect(page.getByText(await gel(page, 36480 - 5472)).first()).toBeVisible()
  })

  test('company offer validation rejects invalid production time', async ({ page }) => {
    await demoLogin(page, 'სტამბა')
    await page.getByRole('tab', { name: /პროდუქცია/ }).click()
    const first = page.locator('li').filter({ has: page.getByText('პოსტერი', { exact: true }) }).first()
    await first.getByRole('spinbutton').nth(1).fill('99')
    await first.getByRole('button', { name: 'შენახვა' }).click()
    await expect(first.getByRole('alert')).toContainText('1-დან 60 დღემდე')
  })
})

// 8×8 px PNG
const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNgYGD4z0AswK4SAFXuAf8EPy+xAAAAAElFTkSuQmCC', 'base64')
