import { randomInt, randomUUID } from 'node:crypto'
import { expect, test as base, type Page } from '@playwright/test'
import { connect } from 'mocksend'
import { makeCode, mayAsk, redeemCode } from '@/lib/sign-in-code/codes'
import { memoryStore } from '@/lib/sign-in-code/store-memory'

// Each test is another caller, so that the limit per caller does not stop them together.
const test = base.extend({
  extraHTTPHeaders: async ({}, give) => give({ 'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` }),
})
const someone = (name: string) => `${name}+${randomUUID()}@example.com`
const wrong = (code: string) => (code === '000000' ? '111111' : '000000')

async function askFor(page: Page, email: string): Promise<string> {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send me a code' }).click()
  await expect(page.getByLabel('Code')).toBeVisible()
  const { codes } = await connect().wait({ to: email, timeout: 15_000 })
  return codes[0]
}

async function enter(page: Page, code: string) {
  await page.getByLabel('Code').fill(code)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

const signedIn = (page: Page) => page.getByRole('heading', { name: 'You are signed in' })
const refused = (page: Page) => page.getByRole('alert').filter({ hasText: 'This code is wrong' })

test('the right code signs in', async ({ page }) => {
  const email = someone('ada')
  await enter(page, await askFor(page, email))
  await expect(signedIn(page)).toBeVisible()
  await expect(page.getByText(email)).toBeVisible()

  await page.reload()
  await expect(signedIn(page)).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByLabel('Email')).toBeVisible()
})

test('a wrong code does not sign in, and the right one still does', async ({ page }) => {
  const code = await askFor(page, someone('ada'))
  await enter(page, wrong(code))
  await expect(refused(page)).toBeVisible()
  await enter(page, code)
  await expect(signedIn(page)).toBeVisible()
})

test('five wrong tries end the code', async ({ page }) => {
  const code = await askFor(page, someone('ada'))
  for (let n = 0; n < 5; n += 1) {
    const answer = page.waitForResponse((response) => response.request().method() === 'POST')
    await enter(page, wrong(code))
    await answer
    await expect(refused(page)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  }
  const answer = page.waitForResponse((response) => response.request().method() === 'POST')
  await enter(page, code)
  await answer
  await expect(refused(page)).toBeVisible()
  await expect(signedIn(page)).toBeHidden()
})

test('the same request a second time does not sign in again', async ({ page, playwright, baseURL }) => {
  const code = await askFor(page, someone('ada'))
  const asked = page.waitForRequest((request) => request.method() === 'POST')
  await enter(page, code)
  const first = await asked
  await expect(signedIn(page)).toBeVisible()

  const stranger = await playwright.request.newContext({ baseURL })
  const again = await stranger.fetch(first.url(), { method: 'POST', headers: await first.allHeaders(), data: first.postDataBuffer() ?? '' })
  expect(await again.text()).toContain('This code is wrong')
  expect(again.headers()['set-cookie'] ?? '').not.toContain('session=')
  await stranger.dispose()
})

test('a code works in the browser that asked for it, and nowhere else', async ({ browser, page, extraHTTPHeaders }) => {
  const other = await (await browser.newContext({ extraHTTPHeaders })).newPage()
  const [ada, bob] = [someone('ada'), someone('bob')]
  const [codeOfAda, codeOfBob] = await Promise.all([askFor(page, ada), askFor(other, bob)])

  if (codeOfAda !== codeOfBob) {
    await enter(other, codeOfAda)
    await expect(refused(other)).toBeVisible()
  }
  await Promise.all([enter(page, codeOfAda), enter(other, codeOfBob)])
  await expect(page.getByText(ada)).toBeVisible()
  await expect(other.getByText(bob)).toBeVisible()
  await other.context().close()
})

test('a code ends after ten minutes, and works once at the same moment', async () => {
  const store = memoryStore()
  const now = new Date()
  const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000)

  const late = await makeCode(store, 'ada@example.com', now)
  expect(await redeemCode(store, late.ticket, late.code, later(10))).toBeNull()
  const inTime = await makeCode(store, 'ada@example.com', now)
  const both = await Promise.all([1, 2].map(() => redeemCode(store, inTime.ticket, inTime.code, later(9))))
  expect(both.filter(Boolean)).toEqual(['ada@example.com'])
})

test('an address gets five codes an hour', async () => {
  const [store, email, now] = [memoryStore(), someone('ada'), new Date()]
  for (let n = 0; n < 5; n += 1) expect(await mayAsk(store, email, `caller ${n}`, now)).toBe(true)
  expect(await mayAsk(store, email, 'one more', now)).toBe(false)
  expect(await mayAsk(store, email, 'one more', new Date(now.getTime() + 61 * 60_000))).toBe(true)
})
