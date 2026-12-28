import 'server-only'
import { Galantis } from 'galantis'
import { remember } from './store'
import { STEPS, type Reply, type Step, type StepName } from './types'

/** Reads GALANTIS_API_KEY. GALANTIS_BASE_URL is for a test against a server of your own. */
const baseUrl = process.env.GALANTIS_BASE_URL || 'https://api.engine.galantis.com'

/** What this app calls itself on each call, so we can see which starter a fault comes from. */
const CLIENT = 'nextjs-starter/1.0.0'

const named: typeof fetch = (input, init) => {
  const headers = new Headers(init?.headers)
  headers.set('Galantis-Client', CLIENT)
  return fetch(input, { ...init, headers })
}

export const galantis = new Galantis({ baseUrl, fetch: named })

/**
 * The host your project receives email at. Any name in front of it reaches you, so there is nothing
 * to register. Null when this key or project can't receive: the email then goes out without it.
 */
export function receivingHost(): Promise<string | null> {
  return remember('receiving-host', async () => {
    const response = await named(`${baseUrl}/api/v1/receiving`, {
      headers: { Authorization: `Bearer ${process.env.GALANTIS_API_KEY}` },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null)
    if (!response?.ok) return null

    const { data } = (await response.json()) as { data: { host: string; state: string }[] }
    return data.find((host) => host.state === 'live')?.host ?? null
  })
}

/** The event holds ids alone, so the words are fetched. Null when there is nothing to show. */
export async function fetchReply(id: string): Promise<{ to: string; reply: Reply } | null> {
  const mail = await galantis.messages.getReceived(id, undefined, { timeout: 4000 })
  if (mail.state !== 'accepted' || !mail.content || !mail.to.address) return null

  // `reply_text` is what the person wrote now. When we can't tell, `text` is the whole email.
  const { reply_text: words, text } = mail.content
  const { authentication } = mail as { authentication?: { dmarc?: string } }

  return {
    to: mail.to.address,
    reply: {
      from: mail.from.name ?? mail.from.address ?? 'Somebody',
      text: String(words ?? text ?? '').slice(0, 4000),
      at: mail.received_at,
      verified: authentication?.dmarc === 'pass',
    },
  }
}

/** The same steps the webhook brings, asked for. It lets you try this without a public address. */
export async function fetchSteps(id: string): Promise<Step[]> {
  const { timeline } = await galantis.messages.getTimeline(id)
  return timeline
    .filter(({ event }) => STEPS.includes(event as StepName))
    .map(({ event, at }) => ({ name: event as StepName, at }))
}
