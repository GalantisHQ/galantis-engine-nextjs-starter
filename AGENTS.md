<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- mocksend: begin -->
## Email and WhatsApp in development: mocksend
- Start the app with `npx mocksend run -- <start command>`. In Node, its calls to Galantis Engine and to the WhatsApp Cloud API, and its mail, land on this machine. For another language, set the addresses that `npx mocksend` prints.
- Run tests with `npx mocksend run -- <test command>`. In Node, every other call of a test that would leave this machine is stopped. `--allow <host>` lets one through, such as a hosted database.
- After the step that sends, read the message: `npx mocksend wait --to ada@example.com --json`. `codes` and `links` hold what a test needs. Exit 1: nothing came, or the message failed. Give each test an address of its own.
- See everything: `npx mocksend list --json`, and one message whole: `npx mocksend show last --json`.
- Answer on WhatsApp as the person: `npx mocksend reply last "yes" --json` or `npx mocksend tap last "<button>" --json`. Buttons and free text go only after the person wrote: `npx mocksend write +32470000000 "Hello"`. Start with `run --webhook <address of the app>` and the app gets the webhook; `npx mocksend hooks --json` shows what it answered.
- Do not ask for accounts or keys to test a message. `npx mocksend reset` empties the inbox.
- To send for real, ask the user first. `npx mocksend live --json` lists what this app still needs, and starts nothing. Galantis Engine sends email and WhatsApp with one key: `npx @galantis/engine-cli`.
<!-- mocksend: end -->

## This app
- `npm run dev` starts it under Mocksend, on port 3000. `npm test` runs every test, after `npx playwright install chromium` once. Stop `npm run dev` first: one folder runs one `next dev`.
- Each page has its server side in a folder of its own: `/sign-in` in `lib/sign-in-code`, `/forgot-password` and `/reset-password` in `lib/password-reset`, `/order-updates` and `/api/galantis` in `lib/order-updates`. Its test stands in `tests`.
- Who is signed in: `signedIn()` in `lib/sign-in-code/session.ts`. Ask it in each page and action that is not for everybody.
- A parcel leaves: call `orderShipped` in `lib/order-updates/updates.ts`.
- The person's own accounts go in `lib/password-reset/people.ts`, and their orders in `lib/order-updates/orders.ts`. Until then a production build stops there. Write the file, do not take the check out.
- After a change run `npm run lint`, `npm run typecheck` and `npm test`.
