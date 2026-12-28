'use client'

import { useRef, useState, useTransition } from 'react'
import { sendEmail } from '@/app/actions'
import { check, type Problem } from '@/lib/check'
import type { Recipient } from '@/lib/recipients'
import type { Progress } from '@/lib/types'
import { Composer } from './composer'
import { Journey, type View } from './journey'

type Props = {
  draft: string
  recipients: Recipient[]
  initial: Progress | null
  hasKey: boolean
  hasWebhook: boolean
}

const OFFLINE: Problem = {
  status: 'error',
  field: null,
  message: 'We couldn’t reach the server. Check your connection, then press again: it won’t send twice.',
}

export function Starter({ draft: first, recipients, initial, hasKey, hasWebhook }: Props) {
  const [draft, setDraft] = useState(first)
  const [view, setView] = useState<View>(initial ? { is: 'email', progress: initial } : { is: 'empty' })
  const [problem, setProblem] = useState<Problem | null>(null)
  const [sending, start] = useTransition()
  const journey = useRef<HTMLElement>(null)

  function send(form: FormData) {
    const words = (name: string) => String(form.get(name)).trim()
    const wrong = check(words('subject'), words('text'))
    if (wrong) return setProblem(wrong)

    form.set('draft', draft)
    start(async () => {
      setProblem(null)
      const answer = await sendEmail(form).catch(() => OFFLINE)

      if (answer.status === 'error') return setProblem(answer)
      if (answer.status === 'refused') setView({ is: 'refused', to: String(form.get('to')), ...answer })
      if (answer.status === 'accepted') {
        setView({ is: 'email', progress: { email: answer.email, steps: [], reply: null } })
        window.history.replaceState(null, '', `?email=${answer.email.id}`)
      }
      // This one is done. The next press is another email, so it gets a draft of its own.
      setDraft(crypto.randomUUID())
      // On a phone the way of the email stands under the form.
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      journey.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
    })
  }

  return (
    <div className="stage" id="starter">
      <Composer recipients={recipients} problem={problem} sending={sending} onSend={send} />
      <Journey
        ref={journey}
        key={view.is === 'email' ? view.progress.email.id : view.is}
        view={view}
        sending={sending}
        hasKey={hasKey}
        hasWebhook={hasWebhook}
      />
    </div>
  )
}
