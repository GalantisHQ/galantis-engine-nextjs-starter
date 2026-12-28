'use server'

import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { GalantisError } from 'galantis'
import { check, type Problem } from '@/lib/check'
import { galantis, receivingHost } from '@/lib/galantis'
import { mayReceive } from '@/lib/recipients'
import { saveEmail, tooMany } from '@/lib/store'
import type { SendAnswer } from '@/lib/types'

export async function sendEmail(form: FormData): Promise<SendAnswer> {
  const field = (name: string) => String(form.get(name) ?? '').trim()
  const [draft, to, subject, text] = [field('draft'), field('to'), field('subject'), field('text')]

  if (!process.env.GALANTIS_API_KEY) return wrong(null, 'Set your key first. The three steps stand beside this form.')
  if (!mayReceive(to)) return wrong('to', 'Choose one of the addresses in the list.')
  const problem = check(subject, text)
  if (problem) return problem

  const visitor = (await headers()).get('x-forwarded-for')?.split(',')[0] ?? 'local'
  if (await tooMany(visitor)) return wrong(null, 'That’s a lot of emails. Wait a minute, then send again.')

  // The same draft with the same words has the same key, so two presses send one email. Other words
  // make another key. The draft is random, so nobody can guess the address that answers come in at.
  const key = createHash('sha256').update(JSON.stringify([draft, to, subject, text])).digest('hex').slice(0, 20)

  try {
    const host = await receivingHost()
    const replyTo = host && `mail-${key}@${host}`
    const message = await galantis.messages.send(
      {
        to,
        subject,
        text,
        category: 'transactional',
        ...(process.env.EMAIL_FROM && { from: process.env.EMAIL_FROM }),
        ...(replyTo && { replyTo }),
      },
      { idempotencyKey: `starter-${key}` },
    )

    if ('decision' in message && message.status === 'refused') {
      const { reason, fix } = message.decision
      return { status: 'refused', reason: String(reason), fix: fix ?? 'Read the reason in the docs.' }
    }

    const email = { id: message.id, to, subject, text, replyTo, acceptedAt: new Date().toISOString() }
    await saveEmail(email)
    return { status: 'accepted', email }
  } catch (error) {
    if (!(error instanceof GalantisError)) throw error
    // `fix` is a sentence that says what to do. The code and the request id are for your log.
    console.error('Galantis Engine:', error.code, error.fix, error.requestId)
    return wrong(null, error.code === 'too_many_requests' ? 'We’re busy. Wait a minute, then send again.' : error.fix)
  }
}

function wrong(field: Problem['field'], message: string): Problem {
  return { status: 'error', field, message }
}
