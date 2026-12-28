import type { SendAnswer } from './types'

export type Problem = Extract<SendAnswer, { status: 'error' }>

/** The form asks this before it sends, and the server asks it again: a form can be passed by. */
export function check(subject: string, text: string): Problem | null {
  if (!subject || subject.length > 150) {
    return { status: 'error', field: 'subject', message: 'Write a subject of 1 to 150 characters.' }
  }
  if (!text || text.length > 2000) {
    return { status: 'error', field: 'text', message: 'Write a message of 1 to 2,000 characters.' }
  }
  return null
}
