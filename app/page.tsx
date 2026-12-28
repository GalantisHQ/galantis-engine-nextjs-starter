import { randomUUID } from 'node:crypto'
import { Starter } from '@/components/starter'
import { Mark } from '@/components/icons'
import { links } from '@/lib/links'
import { recipients } from '@/lib/recipients'
import { findEmail, readProgress } from '@/lib/store'

type Props = { searchParams: Promise<{ email?: string | string[] }> }

export default async function Page({ searchParams }: Props) {
  // The id stands in the address, so a refresh keeps the email you were looking at.
  const { email: id } = await searchParams
  const email = typeof id === 'string' ? await findEmail(id) : null
  const progress = email && { email, ...(await readProgress(email.id)) }

  return (
    <>
      <header className="bar">
        <span className="brand" translate="no">
          <Mark />
          Galantis Engine
          <span className="brand__sub">Next.js starter</span>
        </span>
        <nav aria-label="Links">
          <a className="link" href={links.docs}>
            Docs
          </a>
          <a className="button button--light button--small" href={links.deploy}>
            Deploy
          </a>
        </nav>
      </header>

      <main>
        <div className="intro">
          <h1>
            Send an email. <span>See it arrive.</span>
          </h1>
          <p>It leaves from a server action, and a signed webhook tells you each step on its way.</p>
        </div>

        <Starter
          draft={randomUUID()}
          recipients={recipients()}
          initial={progress}
          hasKey={Boolean(process.env.GALANTIS_API_KEY)}
          hasWebhook={Boolean(process.env.GALANTIS_WEBHOOK_SECRET)}
        />
      </main>

      <footer className="foot">
        <p>The sandbox addresses reach nobody, so you can press the button as often as you like.</p>
        <a className="link" href={links.repository}>
          Read the code
        </a>
      </footer>
    </>
  )
}
