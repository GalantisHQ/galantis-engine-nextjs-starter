export type Email = {
  /** The id of the message at Galantis Engine. */
  id: string
  to: string
  subject: string
  text: string
  /** Where an answer comes in, or null when this project receives no email. */
  replyTo: string | null
  acceptedAt: string
}

/** What can become of an email after we handed it over. */
export const STEPS = ['sent', 'delivered', 'bounced', 'complained', 'failed'] as const

export type StepName = (typeof STEPS)[number]

export type Step = { name: StepName; at: string }

export type Reply = {
  from: string
  text: string
  at: string
  /** Whether the address in From passed DMARC. Anybody can write any name there. */
  verified: boolean
}

export type Progress = { email: Email; steps: Step[]; reply: Reply | null }

export type SendAnswer =
  | { status: 'accepted'; email: Email }
  | { status: 'refused'; reason: string; fix: string }
  | { status: 'error'; field: 'to' | 'subject' | 'text' | null; message: string }
