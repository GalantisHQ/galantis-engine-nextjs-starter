import { existsSync } from 'node:fs'
import { expect, test } from '@playwright/test'

for (const [link, path] of [['Sign in', 'sign-in'], ['Reset a password', 'forgot-password'], ['Follow an order', 'order-updates']]) {
  test(`the first page leads to /${path}`, async ({ page }) => {
    test.skip(!existsSync(`app/${path}/page.tsx`), 'You took this page out.')
    await page.goto('/')
    await page.getByRole('link', { name: link }).click()
    await expect(page).toHaveURL(`/${path}`)
  })
}

for (const [button, end] of [['Send one that arrives', 'delivered'], ['Send one that bounces', 'bounced']]) {
  test(`${button}: ${end}`, async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByRole('listitem').filter({ hasText: end })).toBeVisible()
  })
}

test.describe('a press counts before the script of the page is there', () => {
  test.beforeEach(({ page }) => page.route(/\/_next\/static\/.*\.js/, (route) => route.abort()))

  test('on the first page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Send one that arrives' }).click()
    await expect(page.getByRole('listitem').filter({ hasText: 'on its way' })).toBeVisible()
  })

  test('on the page to sign in', async ({ page }) => {
    test.skip(!existsSync('app/sign-in/page.tsx'), 'You took this page out.')
    await page.goto('/sign-in')
    await page.getByLabel('Email').fill('early@example.com')
    await page.getByRole('button', { name: 'Send me a code' }).click()
    await expect(page.getByText('We sent a code to early@example.com')).toBeVisible()
  })
})
