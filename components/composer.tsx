'use client'

import { useEffect, useRef, useState, type SubmitEvent, type KeyboardEvent } from 'react'
import type { Recipient } from '@/lib/recipients'

type Props = {
  recipients: Recipient[]
  problem: { field: string | null; message: string } | null
  sending: boolean
  onSend: (form: FormData) => void
}

export function Composer({ recipients, problem, sending, onSend }: Props) {
  const form = useRef<HTMLFormElement>(null)
  const [to, setTo] = useState(recipients[0])

  useEffect(() => {
    if (problem?.field) form.current?.querySelector<HTMLElement>(`[name="${problem.field}"]`)?.focus()
  }, [problem])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!sending) onSend(new FormData(event.currentTarget))
  }

  function sendWithKeys(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) form.current?.requestSubmit()
  }

  const about = (field: string) =>
    problem?.field === field ? { 'aria-invalid': true, 'aria-describedby': 'problem' } : {}

  return (
    <form ref={form} className="composer" onSubmit={submit} noValidate aria-label="New email">
      <fieldset className="field">
        <legend>To</legend>
        <div className="choices">
          {recipients.map((recipient) => (
            <label className="choice" key={recipient.address}>
              <input
                type="radio"
                name="to"
                value={recipient.address}
                checked={recipient === to}
                onChange={() => setTo(recipient)}
                {...about('to')}
              />
              <span>{recipient.label}</span>
            </label>
          ))}
        </div>
        <p className="hint" aria-live="polite">
          <code translate="no">{to?.address}</code>
          {to?.ending}
        </p>
      </fieldset>

      <div className="field">
        <label htmlFor="subject">Subject</label>
        <input
          id="subject"
          name="subject"
          type="text"
          autoComplete="off"
          defaultValue="Your order 1001 is packed"
          placeholder="Your order 1001 is packed…"
          {...about('subject')}
        />
      </div>

      <div className="field">
        <label htmlFor="text">Message</label>
        <textarea
          id="text"
          name="text"
          rows={5}
          defaultValue={'Hi Ada,\n\nYour order 1001 leaves today.\nIt arrives tomorrow.'}
          placeholder="Hi Ada, your order 1001 leaves today…"
          onKeyDown={sendWithKeys}
          {...about('text')}
        />
      </div>

      <div className="send">
        <button className="button button--light" type="submit" aria-disabled={sending}>
          {sending && <span className="spinner" aria-hidden="true" />}
          Send email
        </button>
        <p id="problem" className="problem" role="alert">
          {problem?.message}
        </p>
      </div>
    </form>
  )
}
