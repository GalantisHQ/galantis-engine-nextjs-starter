'use server'

import { Galantis, GalantisError } from 'galantis'
import { cookies, headers } from 'next/headers'
import { after } from 'next/server'
import { makeCode, mayAsk, MINUTES, redeemCode } from './codes'
import { mayEnter, SAFE, signIn } from './session'
import { store } from './store'

const TICKET = 'sign_in_ticket'
export type Asked = { sentTo?: string; error?: string }
export type Checked = { error?: string }

export async function askForCode(_: Asked, form: FormData): Promise<Asked> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(email)) {
    return { error: 'Write an email address, such as ada@example.com.' }
  }
  // The first address is the caller only when your host sets this header itself, as Vercel does. Else read it from your proxy.
  const caller = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
  if (!(await mayAsk(store, email, caller))) return { error: 'Too many codes were asked for. Try again in an hour.' }

  const { ticket, code } = await makeCode(store, email)
  const jar = await cookies()
  jar.set(TICKET, ticket, { ...SAFE, maxAge: MINUTES * 60 })
  // After the answer, so that its time does not tell whether there is an account.
  after(() => send(email, code))
  return { sentTo: email }
}

export async function checkCode(_: Checked, form: FormData): Promise<Checked> {
  const jar = await cookies()
  const ticket = jar.get(TICKET)?.value
  const email = ticket ? await redeemCode(store, ticket, String(form.get('code') ?? '')) : null
  if (!email) return { error: 'This code is wrong, or it no longer works. You can ask for a new one.' }
  jar.delete(TICKET)
  await signIn(email)
  return {}
}

export async function signOut(): Promise<void> {
  const jar = await cookies()
  jar.delete('session')
}

async function send(email: string, code: string): Promise<void> {
  if (!(await mayEnter(email))) return
  const note = `It works once, for ${MINUTES} minutes, in the browser where you asked for it. Did you not ask for it? Then you do not have to do anything.`
  try {
    const sent = await new Galantis().messages.send({
      to: email,
      from: process.env.EMAIL_FROM,
      category: 'authentication',
      subject: 'Your sign-in code',
      text: `Your sign-in code is ${code}.\n\n${note}`,
      html: `<p>Your sign-in code is</p><p style="font-size:32px;letter-spacing:6px"><strong>${code}</strong></p><p>${note}</p>`,
    })
    if ('decision' in sent && sent.status === 'refused') console.error('The sign-in code was not sent:', sent.decision.reason)
  } catch (error) {
    // The code of the error alone: the rest could hold the address or the sign-in code.
    console.error('The sign-in code was not sent:', error instanceof GalantisError ? error.code : 'unknown')
  }
}
