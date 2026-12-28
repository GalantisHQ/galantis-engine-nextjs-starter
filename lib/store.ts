import 'server-only'
import { getCache } from '@vercel/functions'
import { STEPS, type Email, type Progress, type Reply, type Step } from './types'

/*
 * The Runtime Cache of Vercel. It needs no account and no setup, and on your machine it is a map in
 * memory. It may forget at any time, so a real app keeps this in a database: change this file only.
 *
 * Two events can come in at the same moment. So each fact has a key of its own, and nothing is
 * read, changed and written back.
 */
const ONE_DAY = 24 * 60 * 60

const store = () => getCache({ namespace: 'galantis-nextjs-starter' })

async function read<Value>(key: string): Promise<Value | null> {
  return ((await store().get(key)) as Value | null | undefined) ?? null
}

async function write(key: string, value: unknown, ttl = ONE_DAY): Promise<void> {
  await store().set(key, value, { ttl })
}

export async function saveEmail(email: Email): Promise<void> {
  await write(`email:${email.id}`, email)
  if (email.replyTo) await write(`address:${email.replyTo}`, email.id)
}

export function findEmail(id: string): Promise<Email | null> {
  return read<Email>(`email:${id}`)
}

export function emailIdOf(replyAddress: string): Promise<string | null> {
  return read<string>(`address:${replyAddress.toLowerCase()}`)
}

export function saveStep(id: string, step: Step): Promise<void> {
  return write(`step:${id}:${step.name}`, step)
}

export function saveReply(id: string, reply: Reply): Promise<void> {
  return write(`reply:${id}`, reply)
}

export async function readProgress(id: string): Promise<Omit<Progress, 'email'>> {
  const [reply, ...steps] = await Promise.all([
    read<Reply>(`reply:${id}`),
    ...STEPS.map((name) => read<Step>(`step:${id}:${name}`)),
  ])
  return { reply, steps: steps.filter((step) => step !== null) }
}

/** Counts by the minute. Two requests at once can count as one, so this is a brake and no lock. */
export async function tooMany(visitor: string, limit = 6): Promise<boolean> {
  const key = `sends:${visitor}:${Math.floor(Date.now() / 60_000)}`
  const sends = ((await read<number>(key)) ?? 0) + 1
  await write(key, sends, 60)
  return sends > limit
}

export async function remember(key: string, make: () => Promise<string | null>): Promise<string | null> {
  const known = await read<string>(key)
  if (known) return known
  const made = await make()
  if (made) await write(key, made)
  return made
}
