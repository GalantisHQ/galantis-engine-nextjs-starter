import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import type { CodeStore } from './store'

export const MINUTES = 10
const TRIES = 5
const PER_ADDRESS = 5
const PER_CALLER = 30

/** With the key of your app, because six digits without one are found in a second by whoever reads the table. */
export function hash(purpose: string, value: string): string {
  const secret = process.env.APP_SECRET ?? ''
  if (secret.length < 32 && process.env.NODE_ENV === 'production') {
    throw new Error('Set APP_SECRET to 32 characters or more. `openssl rand -base64 32` makes one.')
  }
  return createHmac('sha256', secret || 'only on your own machine').update(`${purpose}:${value}`).digest('hex')
}

/** In the same time for a wrong value as for a right one, so that nobody can measure how much of it fits. */
export function same(a: string, b: string): boolean {
  return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
}

/** Counts in an hour, for the address and for who asks: nobody fills the mailbox of somebody else. */
export async function mayAsk(store: CodeStore, email: string, caller: string, now = new Date()): Promise<boolean> {
  const until = new Date(now.getTime() + 60 * 60_000)
  const byCaller = await store.hit(hash('caller', caller), until, now)
  if (byCaller > PER_CALLER) return false
  return (await store.hit(hash('address', email), until, now)) <= PER_ADDRESS
}

/** The ticket goes in a cookie. Without it the code is worth nothing, so a code that was read or guessed elsewhere does not work. */
export async function makeCode(store: CodeStore, email: string, now = new Date()) {
  const ticket = randomBytes(32).toString('base64url')
  const code = String(randomInt(1_000_000)).padStart(6, '0')
  const expiresAt = new Date(now.getTime() + MINUTES * 60_000)
  await store.save({ id: hash('ticket', ticket), email, codeHash: hash('code', `${ticket}:${code}`), expiresAt }, now)
  return { ticket, code }
}

/** The address of the person, or null. It does not say why, for a reason helps only who guesses. */
export async function redeemCode(store: CodeStore, ticket: string, code: string, now = new Date()): Promise<string | null> {
  const id = hash('ticket', ticket)
  const row = await store.countTry(id, TRIES, now)
  if (!row || !same(row.codeHash, hash('code', `${ticket}:${code}`))) return null
  return (await store.take(id)) ? row.email : null
}
