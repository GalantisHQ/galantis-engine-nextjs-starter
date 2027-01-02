import { randomInt, randomUUID } from 'node:crypto'
import { expect, test as base, type Page } from '@playwright/test'
import { connect } from 'mocksend'
import { makeToken, redeemToken } from '@/lib/password-reset/links'
import { memoryStore } from '@/lib/password-reset/store-memory'

// Each test is another caller, so that the limit per caller does not stop them together.
const test = base.extend({
  extraHTTPHeaders: async ({}, give) => give({ 'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` }),
})
const someone = (name: string) => `${name}+${randomUUID()}@example.com`
const PASSWORD = 'four words make one'

async function ask(page: Page, email: string) {
  await page.goto('/forgot-password')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send me a link' }).click()
  await expect(page.getByText('If this address has an account, a link is on its way. It works for 30 minutes.')).toBeVisible()
}

async function linkFor(page: Page, email: string): Promise<string> {
  await ask(page, email)
  const { links } = await connect().wait({ to: email, text: 'Choose a new password', timeout: 15_000 })
  return links[0]
}

async function choose(page: Page, link: string) {
  await page.goto(link)
  await page.getByLabel('New password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Change my password' }).click()
}

const changed = (page: Page) => page.getByRole('status').filter({ hasText: 'Your password is changed' })
const refused = (page: Page) => page.getByRole('alert').filter({ hasText: 'This link no longer works' })

test('the link changes the password, and the person hears it', async ({ page }) => {
  const email = someone('ada')
  await choose(page, await linkFor(page, email))
  await expect(changed(page)).toBeVisible()
  await connect().wait({ to: email, text: 'Your password was changed', timeout: 15_000 })
})

test('a link works once', async ({ page }) => {
  const link = await linkFor(page, someone('ada'))
  await choose(page, link)
  await expect(changed(page)).toBeVisible()
  await page.goto('about:blank')
  await choose(page, link)
  await expect(refused(page)).toBeVisible()
})

test('a wrong link changes nothing, and the right one still works', async ({ page }) => {
  const link = await linkFor(page, someone('ada'))
  await choose(page, `${link.split('#')[0]}#${'x'.repeat(43)}`)
  await expect(refused(page)).toBeVisible()
  await page.goto('about:blank')
  await choose(page, link)
  await expect(changed(page)).toBeVisible()
})

test('who has no account reads the same words, and gets no email', async ({ page }) => {
  const stranger = `stranger+${randomUUID()}@example.org`
  await ask(page, stranger)
  await ask(page, someone('ada'))
  await new Promise((done) => setTimeout(done, 1_000))
  expect(await connect().messages({ to: stranger })).toEqual([])
})

test('the token goes to the server in no address', async ({ page }) => {
  const link = await linkFor(page, someone('ada'))
  const token = link.split('#')[1]
  const asked: string[] = []
  page.on('request', (request) => asked.push(request.url(), request.headers().referer ?? ''))
  await choose(page, link)
  await expect(changed(page)).toBeVisible()
  expect(token.length).toBeGreaterThan(40)
  expect(asked.filter((url) => url.split('#')[0].includes(token))).toEqual([])
})

test('two people at once each change their own', async ({ browser, page, extraHTTPHeaders }) => {
  const other = await (await browser.newContext({ extraHTTPHeaders })).newPage()
  const [ofAda, ofBob] = await Promise.all([linkFor(page, someone('ada')), linkFor(other, someone('bob'))])
  expect(ofAda).not.toBe(ofBob)
  await Promise.all([choose(page, ofAda), choose(other, ofBob)])
  await expect(changed(page)).toBeVisible()
  await expect(changed(other)).toBeVisible()
  await other.context().close()
})

test('a link ends after thirty minutes, works once at the same moment, and takes the older ones with it', async () => {
  const [store, email, now] = [memoryStore(), someone('ada'), new Date()]
  const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000)

  expect(await redeemToken(store, await makeToken(store, email, now), later(30))).toBeNull()
  const [older, newer] = [await makeToken(store, email, now), await makeToken(store, email, now)]
  const both = await Promise.all([1, 2].map(() => redeemToken(store, newer, later(29))))
  expect(both.filter(Boolean)).toEqual([email])
  expect(await redeemToken(store, older, later(29))).toBeNull()
})
