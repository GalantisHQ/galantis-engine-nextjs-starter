# Galantis Engine for Next.js

[![Galantis Engine for Next.js](https://raw.githubusercontent.com/GalantisHQ/galantis-engine-nextjs-starter/main/.github/cover.png)](https://www.galantis.com/engine/nextjs)

[![License: MIT](https://img.shields.io/badge/license-MIT-143cff)](LICENSE)

[Guide for Next.js](https://www.galantis.com/engine/nextjs) · [Documentation](https://www.galantis.com/engine/docs) · [Get an API key](https://console.engine.galantis.com/sign-up)

A small Next.js app that sends an email with [Galantis Engine](https://www.galantis.com/engine) and follows it to the mailbox with a signed webhook. App Router, TypeScript, one stylesheet, no database.

The call that sends, in a server action:

```ts
'use server'

import { Galantis } from 'galantis'

const galantis = new Galantis() // reads GALANTIS_API_KEY

export async function sendEmail() {
  const message = await galantis.messages.send({
    to: 'delivered@test.galantisemail.com',
    subject: 'Your order 1001 is packed',
    text: 'Hi Ada, your order 1001 leaves today.',
  })
  return { id: message.id, status: message.status } // queued, or refused
}
```

![The form on the left. On the right the email was accepted, sent and delivered.](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FGalantisHQ%2Fgalantis-engine-nextjs-starter&project-name=galantis-engine-nextjs-starter&repository-name=galantis-engine-nextjs-starter&env=GALANTIS_API_KEY&envDescription=Your+sandbox+key+of+Galantis+Engine.+You+get+one+when+you+sign+up.&envLink=https%3A%2F%2Fwww.galantis.com%2Fengine%2Fmessaging%2Fguides%2Fsandbox)

You need a sandbox key. [Sign up](https://console.engine.galantis.com) and you get one: no domain, no card. Vercel asks for it as `GALANTIS_API_KEY`.

## Run it on your machine

You need Node.js 22.12 or later.

1. Run `npx create-next-app@latest my-app --example https://github.com/GalantisHQ/galantis-engine-nextjs-starter`, or clone this repository and run `npm install`.
2. Copy `.env.example` to `.env.local` and put your sandbox key in it, as `GALANTIS_API_KEY`.
3. Run `npm run dev`, open http://localhost:3000 and press **Send email**.

Without a webhook the page asks the API for each step, so this works on localhost too.

## Get each step by itself

The steps come in through a webhook, so the app needs a public `https` address: your deployment, or a tunnel to your machine.

1. [Add a webhook](https://www.galantis.com/engine/messaging/guides/webhooks) in the sandbox for `https://<your app>/api/webhooks/galantis`, with the events `message.sent`, `message.delivered`, `message.bounced`, `message.complained`, `message.failed` and `message.received`.
2. Set its signing secret as `GALANTIS_WEBHOOK_SECRET`, and deploy again.
3. Send an email in the app. Each step shows on the page a moment after it happened.

## How it works

1. The form calls a server action, [`app/actions.ts`](./app/actions.ts). The key stays on the server.
2. The action makes an idempotency key from the draft and its words. Two presses send one email.
3. `galantis.messages.send` answers with an id and `queued`, or with `refused`, the reason and what to do.
4. Engine calls [`app/api/webhooks/galantis/route.ts`](./app/api/webhooks/galantis/route.ts) for each step.
5. The route checks the signature on the raw body before it parses anything. A wrong one gets `401`.
6. It saves the step under a key of its own, so two events at the same moment don't overwrite each other.
7. The page looks every second while the email travels.

## Who it can write to

A public page that emails any address is a gift to spammers. So this one can't. [`lib/recipients.ts`](./lib/recipients.ts) holds the four sandbox addresses, and the server refuses every other one. They reach nobody, whichever key you use. A visitor can send six emails a minute. That count is a brake and no lock: for a busy page, add a rate limit rule in the Vercel Firewall.

To write to people you know, set a production key and these two:

| Variable | What it is |
| --- | --- |
| `EMAIL_FROM` | The sender, on a domain you verified: `Your Shop <hello@news.yourshop.com>` |
| `ALLOWED_RECIPIENTS` | Who may get an email, with a comma between them |

Then put a login in front of the page.

## Before you build a real app on it

- **Change the store.** [`lib/store.ts`](./lib/store.ts) uses the Runtime Cache of Vercel. It needs no setup, and it can forget at any time. Keep your emails in a database: that file is the only one that changes.
- **Keep one region.** The Runtime Cache is per region, and so is what this app remembers.

## Documentation and help

- [Galantis Engine for Next.js](https://www.galantis.com/engine/nextjs): how it works, with examples
- [Documentation](https://www.galantis.com/engine/docs) and [every error with its fix](https://www.galantis.com/engine/messaging/errors)
- For AI assistants and coding agents: [llms.txt](https://www.galantis.com/engine/llms.txt). Every page of the documentation is also there as Markdown: add `.md` to its address
- Questions: support@galantis.com, or [an issue on GitHub](https://github.com/GalantisHQ/galantis-engine-nextjs-starter/issues)

## License

[MIT](LICENSE). Galantis is a trade name of DigiFist BV, Antwerp, Belgium. Copy it and build on it. Galantis Engine has its [own terms](https://www.galantis.com/engine/legal/terms-of-service). Next.js is a trademark of Vercel.
