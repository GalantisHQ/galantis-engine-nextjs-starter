import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { hash, same } from './codes'

const DAYS = 30
export const SAFE = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' } as const

/** Is your app for people you know only? Look the address up here. The visitor gets the same answer either way. */
export async function mayEnter(email: string): Promise<boolean> {
  return email !== ''
}

/** A signed cookie. Do you have sessions already? Start one here, and let `signedIn` read it. */
export async function signIn(email: string): Promise<void> {
  const until = Date.now() + DAYS * 24 * 60 * 60_000
  const words = Buffer.from(JSON.stringify({ email, until })).toString('base64url')
  const jar = await cookies()
  jar.set('session', `${words}.${hash('session', words)}`, { ...SAFE, expires: until })
}

/** The address of who is signed in, or null. Ask it on the server, in each page and action that is not for everybody. */
export async function signedIn(): Promise<string | null> {
  await connection()
  const [words = '', signature = ''] = ((await cookies()).get('session')?.value ?? '').split('.')
  if (!same(signature, hash('session', words))) return null
  const { email, until } = JSON.parse(Buffer.from(words, 'base64url').toString()) as { email: string; until: number }
  return until > Date.now() ? email : null
}
