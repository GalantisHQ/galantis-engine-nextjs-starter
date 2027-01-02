'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { askForLink } from '@/lib/password-reset/actions'

export function ForgotPasswordForm() {
  const [answer, ask, asking] = useActionState(askForLink, {})
  if (answer.done) {
    return <p role="status" className="text-sm text-muted-foreground">If this address has an account, a link is on its way. It works for 30 minutes.</p>
  }
  return (
    <form action={ask} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(answer.error)} />
      </div>
      {answer.error && <p role="alert" className="text-sm text-destructive">{answer.error}</p>}
      <Button type="submit" disabled={asking}>Send me a link</Button>
    </form>
  )
}
