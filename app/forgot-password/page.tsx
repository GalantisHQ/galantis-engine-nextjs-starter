import { ForgotPasswordForm } from '@/components/forgot-password-form'

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto grid w-full max-w-sm gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Forgot your password?</h1>
      <ForgotPasswordForm />
    </main>
  )
}
