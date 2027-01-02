'use client'

import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { Label } from '@/components/ui/label'
import { askForCode, checkCode } from '@/lib/sign-in-code/actions'

export function SignInForm() {
  const [round, setRound] = useState(0)
  return <Steps key={round} startAgain={() => setRound(round + 1)} />
}

function Steps({ startAgain }: { startAgain: () => void }) {
  const [asked, ask, asking] = useActionState(askForCode, {})
  const [checked, check, checking] = useActionState(checkCode, {})
  const [code, setCode] = useState('')

  if (!asked.sentTo) {
    return (
      <form action={ask} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(asked.error)} />
        </div>
        <Problem text={asked.error} />
        <Button type="submit" disabled={asking}>Send me a code</Button>
      </form>
    )
  }

  return (
    <form action={(form) => { setCode(''); check(form) }} className="grid gap-4">
      <p className="text-sm text-muted-foreground">We sent a code to {asked.sentTo}. It works for ten minutes.</p>
      <div className="grid gap-2">
        <Label htmlFor="code">Code</Label>
        <InputOTP id="code" name="code" maxLength={6} pattern={REGEXP_ONLY_DIGITS} value={code} onChange={setCode} autoFocus required aria-invalid={Boolean(checked.error)}>
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((place) => <InputOTPSlot key={place} index={place} />)}
          </InputOTPGroup>
        </InputOTP>
      </div>
      <Problem text={checked.error} />
      <Button type="submit" disabled={checking}>Sign in</Button>
      <Button type="button" variant="ghost" onClick={startAgain}>Ask for a new code</Button>
    </form>
  )
}

function Problem({ text }: { text?: string }) {
  return text ? <p role="alert" className="text-sm text-destructive">{text}</p> : null
}
