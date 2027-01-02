import { setTimeout as pause } from 'node:timers/promises'
import { Galantis } from 'galantis'
import { findOrder, SHOP, type Order } from './orders'
import { store, type UpdateStore } from './store'

/** WhatsApp cannot bring it now. After any other word no email goes, for that word can be a no. */
const EMAIL_INSTEAD = ['whatsapp_window_closed', 'service_reply_already_answered', 'automated_reply_bound_reached', 'contact_unreachable']
/** There is no yes that counts, and there is no no either. */
const NOT_ASKED = ['no_consent', 'no_channel_opt_in', 'unverified_consent', 'consent_expired']

type Tools = { galantis: Galantis; store: UpdateStore }
const tools = (): Tools => ({ galantis: new Galantis(), store })

/** Call this when the parcel leaves. Did it throw? Call it again the same day: each message has a key, so it goes once. */
export async function orderShipped(ref: string, use = tools()): Promise<'whatsapp' | 'email' | 'nowhere'> {
  const order = await findOrder(ref)
  if (!order) throw new Error('There is no such order.')
  const yes = await use.store.yesOf(ref)
  if (!yes) return email(order, use)

  const sent = await use.galantis.messages.send({
    to: yes.phone,
    category: 'transactional',
    text: `Your order ${ref} from ${SHOP} is on its way.`,
    buttons: [{ id: yes.id, title: 'Where is it now?' }],
  }, { idempotencyKey: `order-${ref}-shipped` })
  await use.store.saveMessage(yes.id, sent.id)
  // A refusal is an answer, and no error.
  return sent.status === 'refused' ? emailInstead(order, sent.id, use) : 'whatsapp'
}

/** The person tapped the button. The event names no number, so the button says which order it is. */
export async function buttonTapped(button: string, event: string, use = tools()): Promise<void> {
  const yes = await use.store.find(button)
  const order = yes ? await findOrder(yes.order) : null
  if (!yes || !order || (await use.store.isDone(event))) return
  const sent = await use.galantis.messages.send({
    to: yes.phone,
    category: 'transactional',
    text: `Order ${order.ref} arrives on ${order.arrives}. Follow it here: ${order.track}`,
  }, { idempotencyKey: `answer-${event}` })
  report(sent)
  // Last, so that an event whose work failed is done again. The key above stops a second answer.
  await use.store.done(event)
}

/** A message that left did not arrive. */
export async function messageFailed(message: string, event: string, use = tools()): Promise<void> {
  let yes = await use.store.find(message)
  if (!yes) {
    // The report can be here before orderShipped kept the id of the message.
    await pause(2_000)
    yes = await use.store.find(message)
  }
  const order = yes ? await findOrder(yes.order) : null
  if (!order || (await use.store.isDone(event))) return
  await emailInstead(order, message, use)
  await use.store.done(event)
}

async function emailInstead(order: Order, messageId: string, use: Tools) {
  const { message } = await use.galantis.messages.getTimeline(messageId)
  const reason = message.reason?.code ?? 'unknown'
  if (EMAIL_INSTEAD.includes(reason) && !(await saidNo(message.contact_id, use.galantis))) return email(order, use)
  console.error('An order update went nowhere:', reason)
  return 'nowhere'
}

/** Asked before each email, because "the 24 hours are over" is also the answer for somebody who sent STOP last week. */
async function saidNo(contact: string | null, galantis: Galantis): Promise<boolean> {
  // Without the id of the person this call fails, and then no email goes.
  const { verdicts } = await galantis.contacts.getConsent(contact ?? 'unknown', { channel: 'whatsapp' })
  return verdicts.length === 0 || verdicts.some(({ outcome, code }) => outcome !== 'allowed' && !NOT_ASKED.includes(code))
}

async function email(order: Order, { galantis }: Tools) {
  const sent = await galantis.messages.send({
    to: order.email,
    from: process.env.EMAIL_FROM,
    category: 'transactional',
    subject: `Your order ${order.ref} is on its way`,
    text: `Your order ${order.ref} from ${SHOP} arrives on ${order.arrives}.\n\nFollow it here: ${order.track}`,
  }, { idempotencyKey: `order-${order.ref}-shipped-by-email` })
  return report(sent) ? 'nowhere' : 'email'
}

/** Says why a message was refused. The reason alone: the rest could hold a number or an address. */
function report(sent: Awaited<ReturnType<Galantis['messages']['send']>>): boolean {
  if (!('decision' in sent) || sent.status !== 'refused') return false
  console.error('An order update was refused:', sent.decision.reason)
  return true
}
