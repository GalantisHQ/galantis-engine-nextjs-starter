import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { FirstEmail } from '@/components/first-email'

const pages = [
  { path: 'sign-in', title: 'Sign in', text: 'With a code of six digits by email. No password.' },
  { path: 'forgot-password', title: 'Reset a password', text: 'With a link by email that works once.' },
  { path: 'order-updates', title: 'Follow an order', text: 'On WhatsApp, or by email where WhatsApp cannot bring it.' },
]
const here = process.env.PAGES?.split(',') ?? []
/** Only with `npm run dev`: the screen where every message of this app lands. */
const inbox = process.env.MOCKSEND_URL

export default function Home() {
  return (
    <main className="mx-auto grid w-full max-w-xl gap-12 px-6 py-16">
      <header className="grid gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Your app starts here</h1>
        <p className="text-muted-foreground">
          Open a page and try it. {inbox && <>Every message lands in <a className="text-foreground underline underline-offset-4" href={inbox} target="_blank">your inbox on this machine</a>.</>}
        </p>
      </header>

      <ul className="divide-y border-y">
        {pages.map(({ path, title, text }) => (
          <li key={path}>
            {here.includes(path) ? (
              <Link href={`/${path}`} className="group flex items-center justify-between gap-6 py-4">
                <span><span className="block font-medium">{title}</span><span className="text-sm text-muted-foreground">{text}</span></span>
                <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <p className="py-4"><span className="block font-medium">{title}</span><span className="text-sm text-muted-foreground">Not in this build yet. The README says what it needs first.</span></p>
            )}
          </li>
        ))}
      </ul>

      <section className="grid gap-4">
        <div className="grid gap-1">
          <h2 className="font-medium">Send a first email</h2>
          <p className="text-sm text-muted-foreground">To a test address that belongs to nobody. Each step shows here.</p>
        </div>
        <FirstEmail />
      </section>
    </main>
  )
}
