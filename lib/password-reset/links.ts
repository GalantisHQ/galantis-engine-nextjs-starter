import { createHmac, randomBytes } from 'node:crypto'
import type { LinkStore } from './store'

export const MINUTES = 30
const PER_ADDRESS = 3
const PER_CALLER = 30

/** With the key of your app, so that a table that was read or changed gives nobody a link that works. */
function hash(purpose: string, value: string): string {
  const secret = process.env.APP_SECRET ?? ''
  if (secret.length < 32 && process.env.NODE_ENV === 'production') {
    throw new Error('Set APP_SECRET to 32 characters or more. `openssl rand -base64 32` makes one.')
  }
  return createHmac('sha256', secret || 'only on your own machine').update(`${purpose}:${value}`).digest('hex')
}

/** Counts in an hour, for the address and for who asks: nobody fills the mailbox of somebody else. */
export async function mayAsk(store: LinkStore, email: string, caller: string, now = new Date()): Promise<boolean> {
  const until = new Date(now.getTime() + 60 * 60_000)
  const byCaller = await store.hit(hash('reset-caller', caller), until, now)
  if (byCaller > PER_CALLER) return false
  return (await store.hit(hash('reset-address', email), until, now)) <= PER_ADDRESS
}

/** 32 random bytes. Nobody guesses those, so wrong tries are not counted. */
export async function makeToken(store: LinkStore, email: string, now = new Date()): Promise<string> {
  const token = randomBytes(32).toString('base64url')
  await store.save({ id: hash('reset', token), email, expiresAt: new Date(now.getTime() + MINUTES * 60_000) }, now)
  return token
}

/** The address of the person, or null. The link is gone then, and so is every other link of this person. */
export async function redeemToken(store: LinkStore, token: string, now = new Date()): Promise<string | null> {
  return store.take(hash('reset', token), now)
}

/** From your own setting and never from the request: else a stranger names the host that the link in the email goes to. */
export function appUrl(path: string): string {
  const base = process.env.APP_URL
  if (!base && process.env.NODE_ENV === 'production') throw new Error('Set APP_URL to the address of your app, such as https://example.com.')
  return new URL(path, base || `http://localhost:${process.env.PORT ?? 3000}`).href
}
