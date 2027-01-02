import type { UpdateStore, Yes } from './store'

type Kept = { yeses: Map<string, Yes & { message?: string }>; events: Set<string> }

/** In the memory of one server, for your own machine and for tests. */
export function memoryStore(): UpdateStore {
  // A restart would lose who said yes, and to which words.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The order updates are kept in memory. Use lib/order-updates/store-postgres.ts in production.')
  }
  // Next.js loads a file again after each change, and the yeses outlive that.
  const all = globalThis as { orderUpdates?: Kept }
  const { yeses, events } = (all.orderUpdates ??= { yeses: new Map(), events: new Set() })

  return {
    async saveYes(yes) {
      yeses.set(yes.id, yes)
    },
    async yesOf(order) {
      return [...yeses.values()].findLast((yes) => yes.order === order) ?? null
    },
    async saveMessage(yesId, messageId) {
      const yes = yeses.get(yesId)
      if (yes) yes.message = messageId
    },
    async find(id) {
      return yeses.get(id) ?? [...yeses.values()].find((yes) => yes.message === id) ?? null
    },
    async isDone(event) {
      return events.has(event)
    },
    async done(event) {
      events.add(event)
    },
  }
}
