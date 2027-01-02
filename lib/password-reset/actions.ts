'use server'

import { Galantis, GalantisError } from 'galantis'
import { headers } from 'next/headers'
import { after } from 'next/server'
import { appUrl, makeToken, mayAsk, MINUTES, redeemToken } from './links'
import { hasAccount, setPassword } from './people'
import { store } from './store'

const SHORTEST = 12
export type Answer = { done?: boolean; error?: string }

export async function askForLink(_: Answer, form: FormData): Promise<Answer> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(email)) {
    return { error: 'Write an email address, such as ada@example.com.' }
  }
  // The first address is the caller only when your host sets this header itself, as Vercel does. Else read it from your proxy.
  const caller = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
  if (!(await mayAsk(store, email, caller))) return { error: 'Too many links were asked for. Try again in an hour.' }

  // We look for the account after the answer, so that neither its words nor its time tell who has one.
  after(async () => {
    if (!(await hasAccount(email))) return
    // Behind the #, which a browser sends to no server: so the token stands in no log.
    const link = `${appUrl('/reset-password')}#${await makeToken(store, email)}`
    await send(email, 'Choose a new password', [
      `Choose a new password here: ${link}`,
      `The link works once, for ${MINUTES} minutes. Did you not ask for it? Then you do not have to do anything, and your password stays as it is.`,
    ])
  })
  return { done: true }
}

export async function choosePassword(_: Answer, form: FormData): Promise<Answer> {
  const password = String(form.get('password') ?? '')
  if (password.length < SHORTEST || password.length > 200) return { error: `Choose a password of ${SHORTEST} characters or more.` }

  // The link is used up before the password changes, so that two requests at the same moment change it once.
  const email = await redeemToken(store, String(form.get('token') ?? ''))
  if (!email) return { error: 'This link no longer works. Ask for a new one.' }
  await setPassword(email, password)
  // The person hears it, for it may have been somebody else.
  after(() => send(email, 'Your password was changed', [
    'The password of your account was changed just now.',
    `Was this not you? Choose a new one at once: ${appUrl('/forgot-password')}`,
  ]))
  return { done: true }
}

async function send(email: string, subject: string, lines: string[]): Promise<void> {
  try {
    const sent = await new Galantis().messages.send({
      to: email,
      from: process.env.EMAIL_FROM,
      category: 'authentication',
      subject,
      text: lines.join('\n\n'),
    })
    if ('decision' in sent && sent.status === 'refused') console.error(`"${subject}" was not sent:`, sent.decision.reason)
  } catch (error) {
    // The code of the error alone: the rest could hold the address or the link.
    console.error(`"${subject}" was not sent:`, error instanceof GalantisError ? error.code : 'unknown')
  }
}
