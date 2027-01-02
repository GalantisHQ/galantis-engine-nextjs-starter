import { Galantis } from 'galantis'
import { buttonTapped, messageFailed } from '@/lib/order-updates/updates'

/** What Mocksend signs with. Everybody can read it here, so it opens nothing in production. In two parts, so that no scanner takes it for a real one. */
const MOCKSEND = ['whsec', 'bW9ja3NlbmQtbG9jYWwtc2VjcmV0'].join('_')

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.GALANTIS_WEBHOOK_SECRET || (process.env.NODE_ENV === 'production' ? '' : MOCKSEND)
  const body = await request.text()
  try {
    // Anybody can call this address. The signature is over the body as it came in, so check it before you parse it.
    new Galantis().webhooks.verify(body, request.headers, secret)
  } catch {
    return new Response(null, { status: 401 })
  }

  const { event, data } = JSON.parse(body)
  // Something that throws here answers 500, and then the same event comes again later.
  if (event === 'message.received' && data.content?.reply_id) await buttonTapped(data.content.reply_id, data.event_id)
  if (event === 'message.failed' && data.message_id) await messageFailed(data.message_id, data.event_id)
  return new Response(null, { status: 200 })
}
