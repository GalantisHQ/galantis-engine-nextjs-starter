'use client'

import { useActionState } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { sayYes } from '@/lib/order-updates/actions'

export function OrderUpdatesForm({ order, words }: { order: string; words: string }) {
  const [answer, send, sending] = useActionState(sayYes, {})
  if (answer.start) {
    return (
      <div className="grid gap-4">
        <p role="status" className="text-sm text-muted-foreground">One more step: send us START on WhatsApp. The word is typed already.</p>
        <a href={answer.start} target="_blank" rel="noreferrer" className={buttonVariants()}>Open WhatsApp</a>
      </div>
    )
  }
  return (
    <form action={send} className="grid gap-4">
      <input type="hidden" name="order" value={order} />
      <div className="grid gap-2">
        <Label htmlFor="phone">WhatsApp number</Label>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+32 470 00 00 00" defaultValue={answer.phone} required />
      </div>
      <div className="flex items-start gap-2">
        <Checkbox id="yes" name="yes" />
        <Label htmlFor="yes" className="leading-normal">{words}</Label>
      </div>
      {answer.error && <p role="alert" className="text-sm text-destructive">{answer.error}</p>}
      <Button type="submit" disabled={sending}>Send me updates</Button>
    </form>
  )
}
