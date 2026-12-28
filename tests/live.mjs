// The app against the real API, on a test environment, with a sandbox key. Not part of `npm test`.
//   GALANTIS_TEST_KEY=... GALANTIS_TEST_API=https://<host of a test environment> npm run live
// It calls what the form and the page call: the action, the route of one email and the route of the
// webhook, without starting Next. It stops before the first email when the key is not a sandbox key,
// refuses the address of production, writes only to the sandbox's own recipients, takes its webhook
// away again and never prints the key.
import { createHmac, randomUUID } from 'node:crypto'
import { registerHooks } from 'node:module'

const stop = (words) => {
  console.error(words)
  process.exit(1)
}
const { GALANTIS_TEST_KEY: key = '', GALANTIS_TEST_API: api = '' } = process.env
if (!key || !URL.canParse(api)) stop('Set GALANTIS_TEST_KEY to a sandbox key, and GALANTIS_TEST_API to the address of a test environment.')
const { origin, hostname } = new URL(api)
if (/(^|\.)galantis\.com$/.test(hostname) && !/(^|-|\.)(dev|staging)\./.test(hostname)) stop('This is the address of production. Name a test environment.')

// Next finds `@/lib/store` and `./store`, gives nothing for `server-only`, and knows the headers of a visit.
const ROOT = new URL('../', import.meta.url)
const NEXT = { 'server-only': '', 'next/headers': 'export const headers = async () => new Headers()' }
registerHooks({
  resolve: (name, context, next) => {
    if (name in NEXT) return { url: `data:text/javascript,${encodeURIComponent(NEXT[name])}`, shortCircuit: true }
    if (name.startsWith('@/')) return next(new URL(`${name.slice(2)}.ts`, ROOT).href, context)
    const ours = name.startsWith('./') && !context.parentURL?.includes('/node_modules/')
    return next(ours ? `${name}.ts` : name, context)
  },
})
process.env.GALANTIS_API_KEY = key
process.env.GALANTIS_BASE_URL = origin
for (const name of ['GALANTIS_WEBHOOK_SECRET', 'EMAIL_FROM', 'ALLOWED_RECIPIENTS']) delete process.env[name]

const { galantis } = await import('../lib/galantis.ts')
const account = await galantis.apiKeys.getCurrent().catch((error) => stop(`The key did not get in: ${error.status ?? error.code ?? error.name}. Nothing was sent.`))
if (account.environment !== 'sandbox') stop(`The key is a ${account.environment} key. This check sends with a sandbox key alone.`)

const { sendEmail } = await import('../app/actions.ts')
const { GET } = await import('../app/api/emails/[id]/route.ts')
const { POST } = await import('../app/api/webhooks/galantis/route.ts')

let red = 0
const hold = async (what, work) => {
  const [yes, seen] = await work().catch((error) => [false, String(error)])
  if (!yes) red += 1
  console.log(`${yes ? 'green' : 'RED  '}  ${what}: ${JSON.stringify(seen).replaceAll(key, '(key)')}`.slice(0, 300))
}

const stamp = Date.now()
/** The form, sent. The app takes six a minute from one visitor, and this check sends five. */
const press = (to, what, text = 'A check of the starter for Next.js.') => {
  const form = new FormData()
  for (const [name, value] of Object.entries({ draft: `live-${stamp}`, to, subject: `Next.js starter live check ${stamp}: ${what}`, text })) form.set(name, value)
  return sendEmail(form)
}
/** What the page asks each second. */
const page = async (id) => (await GET(new Request(`http://localhost:3000/api/emails/${id}`), { params: Promise.resolve({ id }) })).json()
/** A test environment can take minutes, so the question is asked again, and the time is told. */
const settled = async (id, ends) => {
  const since = Date.now()
  for (;;) {
    const { steps, error } = await page(id)
    const names = steps?.map(({ name }) => name) ?? [error]
    const after_seconds = Math.round((Date.now() - since) / 1000)
    if (names.some((name) => ends.includes(name)) || after_seconds > 240) return { steps: names, after_seconds }
    await new Promise((done) => setTimeout(done, 5000))
  }
}

let mail
await hold('a login mail is accepted', async () => {
  const answer = await press('delivered@test.galantisemail.com', 'your login code', 'Your code is 123456.')
  mail = answer.email
  return [answer.status === 'accepted' && Boolean(mail.id), answer]
})
await hold('a second press sends nothing new', async () => {
  const answer = await press('delivered@test.galantisemail.com', 'your login code', 'Your code is 123456.')
  return [Boolean(mail) && answer.email?.id === mail.id, answer]
})
const receipt = await press('bounced@test.galantisemail.com', 'your receipt', 'You paid 25 euros for order 1001.')
const [arrived, bounced] = await Promise.all([mail, receipt.email].map((email) => email && settled(email.id, ['delivered', 'bounced', 'failed'])))
await hold('the page shows that it was delivered', async () => [arrived?.steps.includes('delivered'), arrived ?? 'nothing was sent'])
await hold('the page shows that a receipt to a mailbox that is not there did not arrive', async () => [
  bounced?.steps.some((name) => ['bounced', 'failed'].includes(name)) && !bounced.steps.includes('delivered'),
  bounced ?? receipt,
])
await hold('a suppressed address is refused, with what to do', async () => {
  const answer = await press('suppressed@test.galantisemail.com', 'a refusal')
  return [answer.status === 'refused' && answer.reason === 'recipient_suppressed' && Boolean(answer.fix), answer]
})

// The API cannot reach this machine, so the event is written here, and signed with the secret of a real endpoint.
await hold('a webhook with the secret of a real endpoint is taken, and one with a wrong signature is not', async () => {
  const { secret, endpoint } = await galantis.webhooks.create({
    url: `https://example.com/nextjs-live-${stamp}/api/webhooks/galantis`,
    event_names: ['message.sent', 'message.delivered', 'message.bounced', 'message.complained', 'message.failed', 'message.received'],
  })
  try {
    process.env.GALANTIS_WEBHOOK_SECRET = secret
    const t = Math.floor(Date.now() / 1000)
    const delivery = randomUUID()
    const body = JSON.stringify({ id: delivery, event: 'message.complained', version: 1, occurred_at: new Date().toISOString(), data: { message_id: mail.id } })
    const bring = async (v1) =>
      (await POST(new Request('http://localhost:3000/api/webhooks/galantis', { method: 'POST', body, headers: { 'Galantis-Delivery-Id': delivery, 'Galantis-Signature': `t=${t},v1=${v1}` } }))).status
    const wrong = await bring('0'.repeat(64))
    const right = await bring(createHmac('sha256', secret).update(`${t}.${delivery}.${body}`).digest('hex'))
    const { steps } = await page(mail.id)
    return [wrong === 401 && right === 200 && steps.some(({ name }) => name === 'complained'), { wrong, right, steps }]
  } finally {
    delete process.env.GALANTIS_WEBHOOK_SECRET
    await galantis.webhooks.delete(endpoint.id)
  }
})

console.log(red ? `${red} red` : 'All green. Not in here: an event that the API brings itself, a reply to an email, a sender on a domain of your own, and Next with its page.')
process.exitCode = red ? 1 : 0
