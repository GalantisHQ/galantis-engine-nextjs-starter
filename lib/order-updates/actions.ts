'use server'

import { randomUUID } from 'node:crypto'
import { findOrder, isTheirs, OUR_NUMBER, WORDS } from './orders'
import { store } from './store'

export type Answer = { start?: string; phone?: string; error?: string }

export async function sayYes(_: Answer, form: FormData): Promise<Answer> {
  const order = String(form.get('order') ?? '')
  const typed = String(form.get('phone') ?? '')
  const phone = typed.replace(/\(0\)|[\s()./-]/g, '')
  if (!(await isTheirs(order)) || !(await findOrder(order))) return { error: 'We do not know this order.' }
  if (form.get('yes') !== 'on') return { phone: typed, error: 'Tick the box if you want updates on WhatsApp.' }
  if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
    return { phone: typed, error: 'Write your number with a plus sign and the country code, such as +32 470 00 00 00.' }
  }
  // Nothing goes to this number yet. It first has to write to you itself, so nobody signs up somebody else.
  await store.saveYes({ id: randomUUID(), order, phone, words: WORDS, place: 'The page of the order', at: new Date() })
  return { start: `https://wa.me/${OUR_NUMBER.replace(/\D/g, '')}?text=START` }
}
