'use client'

import { useActionState, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { sendFirstEmail, stepsOf, type Step } from '@/lib/first-email'

const ENDS = ['delivered', 'bounced', 'failed']
const WAITING: Step[] = [{ event: 'on its way', at: '' }]

export function FirstEmail() {
  const [{ id, error }, send, sending] = useActionState(sendFirstEmail, {})
  const [seen, setSeen] = useState<{ id?: string; steps: Step[] }>({ steps: [] })
  const steps = !sending && seen.id === id && seen.steps.length ? seen.steps : WAITING

  // Asks each second until the email has arrived or come back, for two minutes at most.
  useEffect(() => {
    if (!id) return
    let asked = 0
    const timer = setInterval(async () => {
      const now = await stepsOf(id).catch(() => [])
      if (now.length) setSeen({ id, steps: now })
      if (++asked === 120 || now.some(({ event }) => ENDS.includes(event))) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [id])

  return (
    <div className="grid gap-4">
      <form action={send} className="flex flex-wrap gap-2">
        <Button type="submit" name="ending" value="arrives" disabled={sending}>Send one that arrives</Button>
        <Button type="submit" name="ending" value="bounces" disabled={sending} variant="outline">Send one that bounces</Button>
      </form>
      <div aria-live="polite" className="text-sm">
        {error && !sending && <p className="text-destructive">{error}</p>}
        {(id || sending) && (
          <ol className="grid gap-1">
            {steps.map(({ event, at }) => (
              <li key={event + at} className="flex justify-between">
                <span>{event}</span>
                <time className="text-muted-foreground tabular-nums">{at && new Date(at).toLocaleTimeString()}</time>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
