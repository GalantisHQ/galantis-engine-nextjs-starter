import { ResetPasswordForm } from '@/components/reset-password-form'

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto grid w-full max-w-sm gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <ResetPasswordForm />
    </main>
  )
}
