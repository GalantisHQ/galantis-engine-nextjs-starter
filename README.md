# Galantis Engine for Next.js

[![Galantis Engine for Next.js](https://raw.githubusercontent.com/GalantisHQ/galantis-engine-nextjs-starter/main/.github/cover.png)](https://www.galantis.com/engine/nextjs)

[![License: MIT](https://img.shields.io/badge/license-MIT-143cff)](LICENSE)

An app to start from. Sign-in with a code, password reset and order updates on WhatsApp already work, and each has its tests.

```bash
npx create-next-app@latest my-app --example https://github.com/GalantisHQ/galantis-engine-nextjs-starter
cd my-app
npm run dev
```

Open http://localhost:3000. No account and no key: [Mocksend by Galantis Engine](https://www.npmjs.com/package/mocksend) runs beside the app, and every email and WhatsApp message lands on http://127.0.0.1:4800. You need Node.js 22.12 or later.

![The first page, with links to sign in, to reset a password and to follow an order](.github/first-page.png)

Next.js with the app router, TypeScript, and the theme of [shadcn/ui](https://ui.shadcn.com) as it comes.

## What is in it

| Page | What it does | Its server side |
| --- | --- | --- |
| `/sign-in` | An address, a code of six digits by email, signed in | `lib/sign-in-code` |
| `/forgot-password`, `/reset-password` | A link by email that works once, and a new password | `lib/password-reset` |
| `/order-updates`, `/api/galantis` | The customer says yes, and the order leaves on WhatsApp, or by email instead | `lib/order-updates` |

Signing in takes a code and no password. The reset is there for when your accounts have passwords.

These are our [blocks](https://github.com/GalantisHQ/galantis-engine-blocks), and the code is yours. Their README says what each one guards against.

To see WhatsApp answer, open `/order-updates`, write +32470000000, tick the box and send the form. Then be the customer, in another terminal:

```bash
npx mocksend write +32470000000 START
```

Press "Try it: the order leaves" on the page, and tap the button in the message:

```bash
npx mocksend tap last "Where is it now?"
```

![The inbox of Mocksend, with the emails and WhatsApp messages of this app](.github/inbox.png)

## Test it

Stop `npm run dev` first.

```bash
npx playwright install chromium
npm test
```

The tests read the code in the email and tap the button on WhatsApp, as a person does. Nothing leaves your machine.

## Go live

1. **A key and a domain.** `npx @galantis/engine-cli` gives you a key. [Verify your domain](https://www.galantis.com/engine/messaging/guides/sending-domains), so that the email comes from you.
2. **The variables.** Set those of [`.env.example`](.env.example) at your host. `APP_SECRET` has 32 characters or more, and `APP_URL` is the address of your app.
3. **The store.** With `DATABASE_URL` the three pages keep what they know in Postgres. Make the tables once:

   ```bash
   psql "$DATABASE_URL" -f lib/sign-in-code/schema.sql -f lib/password-reset/schema.sql -f lib/order-updates/schema.sql
   ```

4. **Your accounts and your orders.** Write [`lib/password-reset/people.ts`](lib/password-reset/people.ts) and [`lib/order-updates/orders.ts`](lib/order-updates/orders.ts).
5. **WhatsApp.** Connect your number, and [add a webhook](https://www.galantis.com/engine/messaging/guides/webhooks) for `/api/galantis` with the events `message.received` and `message.failed`.
6. **Each page.** Read the steps under "Before real people use it" in the [README of the blocks](https://github.com/GalantisHQ/galantis-engine-blocks): who may sign in, and the limit per caller behind your host.

`npm run build` stops until you did steps 3 and 4, and says which file it waits for. That is on purpose: a second server does not see a code in the memory of the first, and the accounts and orders in those files are made up.

You do not need all three? Take its folders out of `app`, and its test out of `tests`.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FGalantisHQ%2Fgalantis-engine-nextjs-starter&project-name=galantis-engine-nextjs-starter&repository-name=galantis-engine-nextjs-starter&env=GALANTIS_API_KEY&envDescription=Your+sandbox+key+of+Galantis+Engine.+You+get+one+when+you+sign+up.&envLink=https%3A%2F%2Fwww.galantis.com%2Fengine%2Fmessaging%2Fguides%2Fsandbox)

This works before you did the steps. You get the first page, which sends an email to a test address and follows it to the mailbox. It needs a sandbox key: [sign up](https://console.engine.galantis.com/sign-up), no domain and no card.

The three pages stay out of that build. Did you do the steps? Take their lines out of [`.vercelignore`](.vercelignore).

## For coding agents

[AGENTS.md](AGENTS.md) says how to start the app, how to read a message that it sent, and where each part is.

## Help

[Guide for Next.js](https://www.galantis.com/engine/nextjs) · [Documentation](https://www.galantis.com/engine/docs) · [Open an issue](https://github.com/GalantisHQ/galantis-engine-nextjs-starter/issues) · support@galantis.com

## License

[MIT](LICENSE)
