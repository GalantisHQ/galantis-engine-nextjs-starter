import { Suspense } from 'react'
import { Button } from '@/components/ui/button'
import { SignInForm } from '@/components/sign-in-form'
import { signOut } from '@/lib/sign-in-code/actions'
import { signedIn } from '@/lib/sign-in-code/session'

export default function SignInPage() {
  return (
    <main className="mx-auto grid w-full max-w-sm gap-6 px-6 py-16">
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  )
}

async function SignIn() {
  const email = await signedIn()
  return (
    <>
      <h1 className="text-2xl font-semibold">{email ? 'You are signed in' : 'Sign in'}</h1>
      {email ? (
        <form action={signOut} className="grid gap-4">
          <p className="text-sm text-muted-foreground">{email}</p>
          <Button type="submit" variant="outline">Sign out</Button>
        </form>
      ) : (
        <SignInForm />
      )}
    </>
  )
}
