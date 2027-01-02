import { createHmac, randomInt, randomUUID } from 'node:crypto'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { Galantis } from 'galantis'
import { connect, start } from 'mocksend'
import { memoryStore } from '@/lib/order-updates/store-memory'
import { orderShipped } from '@/lib/order-updates/updates'

const mock = connect()
const BUTTON = 'Where is it now?'

// Each test is another customer with another order. No country has +999, so these numbers belong to nobody.
function customer() {
  const ref = String(randomInt(1e11))
  return { ref, phone: `+999${String(randomInt(1e11)).padStart(11, '0')}`, email: `ada+${ref}@example.com` }
}
type Customer = ReturnType<typeof customer>

// Mocksend has to know where the app takes its webhooks, unless you said it with --webhook.
let secret = ''
test.beforeAll(async ({}, info) => {
  const { settings } = await (await fetch(`${mock.url}/_mocksend/state`)).json()
  secret = settings.secret
  if (settings.webhook) return
  const headers = { 'content-type': 'application/json' }
  const webhook = new URL('/api/galantis', info.project.use.baseURL).href
  expect((await fetch(`${mock.url}/_mocksend/settings`, { method: 'POST', headers, body: JSON.stringify({ webhook }) })).ok).toBe(true)
})

async function agree(page: Page, { ref, phone }: Customer) {
  await page.goto(`/order-updates?order=${ref}`)
  await page.getByLabel('WhatsApp number').fill(phone)
  await page.getByRole('checkbox').click()
  await page.getByRole('button', { name: 'Send me updates' }).click()
  await expect(page.getByRole('link', { name: 'Open WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/\d+\?text=START$/)
}

async function leave(page: Page, { ref }: Customer) {
  await page.goto(`/order-updates?order=${ref}`)
  await page.getByRole('button', { name: 'the order leaves' }).click()
}

async function onWhatsApp(page: Page, person: Customer) {
  await agree(page, person)
  await mock.write({ from: person.phone, text: 'START' })
  await leave(page, person)
  return mock.wait({ to: person.phone, text: 'is on its way', timeout: 15_000 })
}

/** A webhook as Galantis Engine signs it. */
function deliver(request: APIRequestContext, event: string, version: number, data: object, key = secret) {
  const [id, time] = [randomUUID(), Math.floor(Date.now() / 1000)]
  const body = JSON.stringify({ id, event, version, occurred_at: new Date().toISOString(), data })
  const signature = createHmac('sha256', key).update(`${time}.${id}.${body}`).digest('hex')
  const headers = { 'content-type': 'application/json', 'galantis-signature': `t=${time},v1=${signature}`, 'galantis-delivery-id': id }
  return request.post('/api/galantis', { headers, data: body })
}
const tap = (button: string, event: string) => ({
  raw_type: 'interactive', type: 'interactive_reply', event_id: event, content: { reply_kind: 'button_reply', reply_id: button, title: BUTTON },
})
const answers = (person: Customer) => mock.messages({ to: person.phone, text: 'arrives on' })
const aMoment = () => new Promise((done) => setTimeout(done, 1_000))

test('the order leaves on WhatsApp, and a tap on the button gets its answer', async ({ page }) => {
  const person = customer()
  const news = await onWhatsApp(page, person)
  await mock.act(news.id, { do: 'tap', button: BUTTON })
  await mock.wait({ to: person.phone, text: `Order ${person.ref} arrives on`, timeout: 15_000 })
  expect(await mock.messages({ to: person.email })).toEqual([])
})

test('the box is empty at the start, and nothing is kept without it', async ({ page }) => {
  const person = customer()
  await page.goto(`/order-updates?order=${person.ref}`)
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await page.getByLabel('WhatsApp number').fill(person.phone)
  await page.getByRole('button', { name: 'Send me updates' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Tick the box' })).toBeVisible()

  await mock.write({ from: person.phone, text: 'START' })
  await leave(page, person)
  await mock.wait({ to: person.email, timeout: 15_000 })
  expect(await mock.messages({ to: person.phone })).toEqual([])
})

test('the same webhook twice gives one answer', async ({ page, request }) => {
  const person = customer()
  const news = await onWhatsApp(page, person)
  const event = tap(news.whatsapp?.buttons[0].id ?? '', randomUUID())
  const both = await Promise.all([1, 2].map(() => deliver(request, 'message.received', 2, event)))
  const later = await deliver(request, 'message.received', 2, event)
  expect([...both, later].map((answer) => answer.status())).toEqual([200, 200, 200])
  await aMoment()
  expect(await answers(person)).toHaveLength(1)
})

test('a webhook with another signature does nothing', async ({ page, request }) => {
  const person = customer()
  const news = await onWhatsApp(page, person)
  const event = tap(news.whatsapp?.buttons[0].id ?? '', randomUUID())
  expect((await deliver(request, 'message.received', 2, event, 'another secret')).status()).toBe(401)
  await aMoment()
  expect(await answers(person)).toEqual([])
})

test('a number that WhatsApp cannot reach gets the email, once', async ({ page, request }) => {
  const person = customer()
  const news = await onWhatsApp(page, person)
  await mock.act(news.id, { do: 'fail' })
  await mock.wait({ to: person.email, text: 'is on its way', timeout: 15_000 })
  // The same news in version 1, which names no reason.
  const again = { message_id: news.providerId, channel: 'whatsapp', status: 'failed', event_id: randomUUID() }
  expect((await deliver(request, 'message.failed', 1, again)).status()).toBe(200)
  await aMoment()
  expect(await mock.messages({ to: person.email })).toHaveLength(1)
})

test('who never sent START gets the email', async ({ page }) => {
  const person = customer()
  await agree(page, person)
  await leave(page, person)
  await mock.wait({ to: person.email, text: 'is on its way', timeout: 15_000 })
})

test('25 hours after START the email goes instead', async () => {
  // A Mocksend of its own, because its clock moves for everybody.
  const own = await start({ port: 0, smtpPort: 0 })
  const [store, galantis] = [memoryStore(), new Galantis({ baseUrl: own.url })]
  const [early, late] = [customer(), customer()]
  for (const { ref, phone } of [early, late]) {
    await store.saveYes({ id: randomUUID(), order: ref, phone, words: 'Yes', place: 'A test', at: new Date() })
    await own.write({ from: phone, text: 'START' })
  }
  own.clock.move('+23h')
  expect(await orderShipped(early.ref, { galantis, store })).toBe('whatsapp')
  own.clock.move('+2h')
  expect(await orderShipped(late.ref, { galantis, store })).toBe('email')
  await own.wait({ to: late.email, timeout: 15_000 })
  await own.close()
})

test('after a STOP nothing goes, not by email either', async ({ page }) => {
  const person = customer()
  await agree(page, person)
  await mock.write({ from: person.phone, text: 'START' })
  await mock.write({ from: person.phone, text: 'STOP' })
  await leave(page, person)
  const news = await mock.wait({ to: person.phone, timeout: 15_000 })
  expect(news.status).toBe('failed')
  await aMoment()
  expect(await mock.messages({ to: person.email })).toEqual([])
})

// More answers of Galantis Engine after a STOP, from its documentation. The test above has the one that Mocksend gives.
for (const [reason, code] of [
  ['recipient_suppressed', 'suppressed_channel'],
  ['consent_revoked', 'consent_revoked'],
  ['consent_missing', 'no_consent'],
  ['whatsapp_window_closed', 'suppressed_channel'], // STOP, and the order leaves a day later
  ['whatsapp_window_closed', 'a word of next year'],
]) {
  test(`after a STOP nothing goes, not by email either: ${reason}, ${code}`, async () => {
    const [store, person, id, asked] = [memoryStore(), customer(), randomUUID(), [] as string[]]
    await store.saveYes({ id: randomUUID(), order: person.ref, phone: person.phone, words: 'Yes', place: 'A test', at: new Date() })
    const galantis = new Galantis({
      fetch: async (input, init) => {
        const request = new Request(input, init)
        if (request.method === 'POST') asked.push((await request.json()).to)
        if (request.url.includes('/timeline')) return Response.json({ message: { id, contact_id: id, status: 'refused', reason: { code: reason } }, timeline: [] })
        if (request.url.includes('/consent')) return Response.json({ contact_id: id, channel: 'whatsapp', verdicts: [{ topic: 'order_updates', outcome: 'denied', code }] })
        return Response.json({ id, status: 'refused', decision: { admitted: false, reason } }, { status: 202 })
      },
    })
    expect(await orderShipped(person.ref, { galantis, store })).toBe('nowhere')
    expect(asked).toEqual([person.phone])
  })
}
