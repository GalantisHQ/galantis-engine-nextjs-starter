if (process.env.NODE_ENV === 'production') {
  throw new Error('Write lib/order-updates/orders.ts for your own shop, and then take this check out.')
}

export const SHOP = 'Your Shop'
/** Your own number on WhatsApp. This one belongs to nobody. */
export const OUR_NUMBER = '+12025550100'
/** What the person says yes to: who writes, about what, and how it ends. These words are kept with the yes. */
export const WORDS = `Yes, send me updates about my order from ${SHOP} on WhatsApp. I can send STOP at any time to end them.`

export type Order = { ref: string; email: string; arrives: string; track: string }

/** To try it, every number is an order, and each has an email address of its own. */
export async function findOrder(ref: string): Promise<Order | null> {
  if (!/^\d{1,12}$/.test(ref)) return null
  return { ref, email: `ada+${ref}@example.com`, arrives: 'Thursday', track: `https://example.com/track/${ref}` }
}

/** Does this order belong to who looks at the page? Ask your session, for the number of an order is soon guessed. */
export async function isTheirs(ref: string): Promise<boolean> {
  return ref !== ''
}
