export type Recipient = { address: string; label: string; ending: string }

/** They stand for nobody. Each ends the same way every time, whichever key you use. */
const SANDBOX: Recipient[] = [
  { address: 'delivered@test.galantisemail.com', label: 'Delivered', ending: 'Arrives, as most emails do.' },
  { address: 'bounced@test.galantisemail.com', label: 'Bounced', ending: 'Comes back: the mailbox doesn’t exist.' },
  { address: 'complained@test.galantisemail.com', label: 'Spam report', ending: 'Arrives, and is reported as spam.' },
  { address: 'suppressed@test.galantisemail.com', label: 'Refused', ending: 'Never leaves: we already know it bounces.' },
]

/**
 * The only people this app can write to. A public page that emails any address is a gift to
 * spammers, so there is no way to type one: add yours in ALLOWED_RECIPIENTS.
 */
export function recipients(): Recipient[] {
  const own = (process.env.ALLOWED_RECIPIENTS ?? '')
    .split(',')
    .map((address) => address.trim().toLowerCase())
    .filter((address) => address.includes('@'))
    .map((address) => ({ address, label: address, ending: 'A real person gets this email.' }))

  return [...SANDBOX, ...own]
}

export function mayReceive(address: string): boolean {
  return recipients().some((recipient) => recipient.address === address)
}
