'use client'

import { useEffect, useState, useSyncExternalStore, type Ref } from 'react'
import { links } from '@/lib/links'
import type { Progress, Reply, StepName } from '@/lib/types'
import { Icon } from './icons'

export type View =
  | { is: 'empty' }
  | { is: 'refused'; to: string; reason: string; fix: string }
  | { is: 'email'; progress: Progress }

type Props = { ref: Ref<HTMLElement>; view: View; sending: boolean; hasKey: boolean; hasWebhook: boolean }

type Tone = 'done' | 'busy' | 'bad' | 'next'
type Row = { name: string; tone: Tone; at?: string; note?: string }

const BAD: Partial<Record<StepName, { name: string; note: string }>> = {
  bounced: { name: 'Bounced', note: 'The mailbox doesn’t take it. Don’t send to this address again.' },
  complained: { name: 'Reported as spam', note: 'It arrived, and the person doesn’t want more. We stop for you.' },
  failed: { name: 'Not delivered', note: 'It couldn’t reach the mailbox.' },
}

export function Journey({ ref, view, sending, hasKey, hasWebhook }: Props) {
  const progress = useProgress(view.is === 'email' ? view.progress : null)

  return (
    <section ref={ref} className="journey" aria-label="What became of it" aria-busy={sending}>
      {!hasKey ? (
        <Setup />
      ) : sending ? (
        <Way rows={[{ name: 'Handing it over', tone: 'busy' }, ...AHEAD.slice(1)]} title="On its way out" />
      ) : view.is === 'refused' ? (
        <Way
          title="It didn’t leave"
          about={view.to}
          rows={[{ name: 'Refused', tone: 'bad', note: view.fix }]}
          code={view.reason}
        />
      ) : progress ? (
        <>
          <Way title={progress.email.subject} about={progress.email.to} rows={rowsOf(progress)} />
          <Answer {...progress} hasWebhook={hasWebhook} />
        </>
      ) : (
        <Way title="The way of your email" rows={AHEAD} />
      )}
    </section>
  )
}

const AHEAD: Row[] = [
  { name: 'Accepted', tone: 'next', note: 'We took it, and it has an id.' },
  { name: 'Sent', tone: 'next', note: 'It left for the mail server of the person.' },
  { name: 'Delivered', tone: 'next', note: 'That server took it.' },
]

function rowsOf({ email, steps, reply }: Progress): Row[] {
  const at = (name: StepName) => steps.find((step) => step.name === name)?.at
  const ended = (['bounced', 'failed'] as const).find((name) => at(name))
  const delivered = at('delivered')
  // Events can come in another order than they happened: what follows a step proves the step.
  const sent = at('sent') ?? delivered ?? (ended && at(ended))

  const rows: Row[] = [
    { name: 'Accepted', tone: 'done', at: email.acceptedAt },
    { name: 'Sent', tone: sent ? 'done' : 'busy', at: sent },
  ]
  if (ended && !delivered) return [...rows, { ...BAD[ended]!, tone: 'bad', at: at(ended) }]

  rows.push({ name: 'Delivered', tone: delivered ? 'done' : sent ? 'busy' : 'next', at: delivered })
  if (at('complained')) return [...rows, { ...BAD.complained!, tone: 'bad', at: at('complained') }]

  // Only an email with a reply address of its own can be answered here.
  if (email.replyTo) rows.push({ name: 'Answered', tone: reply ? 'done' : delivered ? 'busy' : 'next', at: reply?.at })
  return rows
}

function Way({ title, about, rows, code }: { title: string; about?: string; rows: Row[]; code?: string }) {
  return (
    <div className="way">
      <h2>{title}</h2>
      {about && <p className="about" translate="no">{about}</p>}
      <ol aria-live="polite">
        {rows.map((row) => (
          <li key={row.name} className={`step step--${row.tone}`}>
            <span className="dot">
              {row.tone === 'done' && <Icon name="check" />}
              {row.tone === 'bad' && <Icon name="cross" />}
            </span>
            <div>
              <strong>{row.name}</strong>
              {row.tone === 'busy' && <span className="hidden"> (waiting)</span>}
              {code && <code translate="no">{code}</code>}
              {row.note && <p>{row.note}</p>}
            </div>
            {row.at && <Time at={row.at} />}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Answer({ email, steps, reply, hasWebhook }: Progress & { hasWebhook: boolean }) {
  const has = (name: StepName) => steps.some((step) => step.name === name)

  if (reply) return <Bubble reply={reply} />
  if (!has('delivered') || has('complained')) return null
  if (!hasWebhook) return <Connect />
  if (!email.replyTo) return null

  const mailto = `mailto:${email.replyTo}?subject=${encodeURIComponent(`Re: ${email.subject}`)}`
  return (
    <div className="note">
      <p>
        <strong>Now answer it.</strong> A sandbox address has no mailbox, so write from your own. This address
        belongs to this one email:
      </p>
      <Copy text={email.replyTo} />
      <a className="button" href={mailto}>
        <Icon name="reply" />
        Write the reply
      </a>
    </div>
  )
}

function Bubble({ reply }: { reply: Reply }) {
  return (
    <figure className="reply">
      <figcaption>
        <strong>{reply.from}</strong>
        <span className={reply.verified ? 'badge' : 'badge badge--warn'}>
          {reply.verified ? 'Sender checked' : 'Sender not proven'}
        </span>
      </figcaption>
      <blockquote>{reply.text}</blockquote>
    </figure>
  )
}

function Setup() {
  return (
    <div className="way">
      <h2>One thing first: your key</h2>
      <ol className="setup">
        <li>
          Sign up at <a href={links.console}>console.engine.galantis.com</a> and take your sandbox key. No domain,
          no card.
        </li>
        <li>
          Set it as <code>GALANTIS_API_KEY</code>: in <code>.env.local</code>, or in the settings of your project
          on Vercel.
        </li>
        <li>Start the app again, or deploy again.</li>
      </ol>
    </div>
  )
}

function Connect() {
  // Only the browser knows the address this app is reached at.
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => '',
  )

  return (
    <div className="note">
      <p>
        <strong>Connect the webhook, and each step comes in by itself.</strong> Until then this page asks for them.{' '}
        <a href={links.webhooks}>Add a webhook</a> for this address, and set its secret as{' '}
        <code>GALANTIS_WEBHOOK_SECRET</code>.
      </p>
      <Copy text={`${origin}/api/webhooks/galantis`} />
    </div>
  )
}

function Copy({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="copy">
      <code translate="no">{text}</code>
      <button type="button" onClick={copy} aria-label={`Copy ${text}`}>
        <Icon name={copied ? 'check' : 'copy'} />
      </button>
      <span className="hidden" aria-live="polite">{copied && 'Copied'}</span>
    </div>
  )
}

/** In the clock of the reader. The server has another one, so the first paint may differ. */
function Time({ at }: { at: string }) {
  return (
    <time dateTime={at} suppressHydrationWarning>
      {new Date(at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
    </time>
  )
}

/** Looks every second while the email travels, slower while it waits for an answer. */
function useProgress(first: Progress | null): Progress | null {
  const [progress, setProgress] = useState(first)
  const id = first?.email.id
  const has = (name: StepName) => progress?.steps.some((step) => step.name === name)
  const over = Boolean(progress?.reply || has('bounced') || has('failed') || has('complained'))
  const pace = has('delivered') ? 3000 : 1000

  useEffect(() => {
    if (!id || over) return
    const timer = setInterval(async () => {
      if (document.hidden) return
      const response = await fetch(`/api/emails/${id}`).catch(() => null)
      if (response?.ok) setProgress((await response.json()) as Progress)
    }, pace)
    return () => clearInterval(timer)
  }, [id, over, pace])

  return progress
}
