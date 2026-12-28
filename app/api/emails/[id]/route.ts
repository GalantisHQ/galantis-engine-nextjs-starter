import { fetchSteps } from '@/lib/galantis'
import { findEmail, readProgress } from '@/lib/store'

/** What became of one email. Its id is long and random, and only the sender's browser has it. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params
  const email = await findEmail(id)
  if (!email) return Response.json({ error: 'not_found' }, { status: 404 })

  const { steps, reply } = await readProgress(id)
  // Without a webhook nothing comes in by itself, so ask.
  const known = process.env.GALANTIS_WEBHOOK_SECRET ? steps : await fetchSteps(id).catch(() => steps)

  return Response.json({ email, steps: known, reply }, { headers: { 'Cache-Control': 'no-store' } })
}
