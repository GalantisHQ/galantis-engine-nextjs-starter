'use server'

import { Galantis, GalantisError } from 'galantis'

export type Sent = { id?: string; error?: string }
export type Step = { event: string; at: string }

// They stand for nobody, and each ends the same way every time. This page writes to no other address, so it can be public.
const TO = { arrives: 'delivered@test.galantisemail.com', bounces: 'bounced@test.galantisemail.com' }

// Ten a minute for all visitors together. Each server counts for itself, so this is a brake and no lock.
let minute = 0
let sends = 0

export async function sendFirstEmail(_before: Sent, form: FormData): Promise<Sent> {
  const now = Math.floor(Date.now() / 60_000)
  if (now !== minute) [minute, sends] = [now, 0]
  if (++sends > 10) return { error: 'That is a lot of emails. Wait a minute, then send again.' }
  if (!process.env.GALANTIS_API_KEY) return { error: 'Set GALANTIS_API_KEY first, or start the app with npm run dev.' }

  try {
    const message = await new Galantis().messages.send({
      to: form.get('ending') === 'bounces' ? TO.bounces : TO.arrives,
      from: process.env.EMAIL_FROM,
      category: 'transactional',
      subject: 'Your order 1001 is packed',
      text: 'Hi Ada, your order 1001 leaves today.',
    })
    if ('decision' in message && message.status === 'refused') return { error: message.decision.fix ?? String(message.decision.reason) }
    return { id: message.id }
  } catch (error) {
    if (!(error instanceof GalantisError)) throw error
    // `fix` is a sentence that says what to do. The code and the request id are for your log.
    console.error('The first email was not sent:', error.code, error.requestId)
    return { error: error.fix }
  }
}

/** What happened to it so far. Only for the two addresses above, so that nobody can look up another message. */
export async function stepsOf(id: string): Promise<Step[]> {
  const { message, timeline } = await new Galantis().messages.getTimeline(id)
  if (!Object.values(TO).includes(String(message.to))) return []
  return timeline.map(({ event, at }) => ({ event, at }))
}
