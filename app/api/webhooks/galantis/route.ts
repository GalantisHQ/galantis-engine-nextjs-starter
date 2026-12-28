import { fetchReply, galantis } from '@/lib/galantis'
import { emailIdOf, saveReply, saveStep } from '@/lib/store'
import { STEPS, type StepName } from '@/lib/types'

type Delivery = {
  event: string
  version: number
  occurred_at: string
  data: { message_id?: string; received_mail_id?: string }
}

/**
 * Galantis Engine calls this when something happens. An event can come twice: saving the same step
 * again changes nothing. Any answer but 2xx, or none in 10 seconds, and it is sent again later.
 */
export async function POST(request: Request): Promise<Response> {
  // The signature is over the bytes as they came in, so read them before anything parses them.
  const body = await request.text()
  try {
    galantis.webhooks.verify(body, request.headers, process.env.GALANTIS_WEBHOOK_SECRET ?? '')
  } catch {
    return new Response(null, { status: 401 })
  }

  const { event, version, occurred_at: at, data } = JSON.parse(body) as Delivery
  const step = event.replace('message.', '') as StepName

  if (data.message_id && STEPS.includes(step)) {
    await saveStep(data.message_id, { name: step, at })
  }

  // Version 3 is an email. The address it came in at says which email it answers.
  if (event === 'message.received' && version === 3 && data.received_mail_id) {
    const answer = await fetchReply(data.received_mail_id)
    const id = answer && (await emailIdOf(answer.to))
    if (id) await saveReply(id, answer.reply)
  }

  return new Response(null, { status: 200 })
}
