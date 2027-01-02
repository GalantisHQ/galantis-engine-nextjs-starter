'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { choosePassword } from '@/lib/password-reset/actions'

export function ResetPasswordForm() {
  const [answer, choose, choosing] = useActionState(choosePassword, {})
  if (answer.done) {
    return <p role="status" className="text-sm text-muted-foreground">Your password is changed. You can sign in with it now.</p>
  }
  return (
    <form
      action={(form) => {
        form.set('token', window.location.hash.slice(1))
        choose(form)
      }}
      className="grid gap-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="password">New password</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required aria-invalid={Boolean(answer.error)} />
        <p className="text-sm text-muted-foreground">12 characters or more.</p>
      </div>
      {answer.error && <p role="alert" className="text-sm text-destructive">{answer.error}</p>}
      <Button type="submit" disabled={choosing}>Change my password</Button>
    </form>
  )
}
