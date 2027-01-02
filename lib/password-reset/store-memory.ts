import type { LinkRow, LinkStore } from './store'

type Kept = { links: Map<string, LinkRow>; hits: Map<string, { count: number; until: Date }> }

/** In the memory of one server, for your own machine and for tests. */
export function memoryStore(): LinkStore {
  // Two servers would not see each other's links, and a restart would lose the limits.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The reset links are kept in memory. Use lib/password-reset/store-postgres.ts in production.')
  }
  // Next.js loads a file again after each change, and the links outlive that.
  const all = globalThis as { resetLinks?: Kept }
  const { links, hits } = (all.resetLinks ??= { links: new Map(), hits: new Map() })

  return {
    async save(row) {
      links.set(row.id, row)
    },
    async take(id, now) {
      const row = links.get(id)
      if (!row || row.expiresAt <= now) return null
      for (const other of links.values()) if (other.email === row.email) links.delete(other.id)
      return row.email
    },
    async hit(id, until, now) {
      const before = hits.get(id)
      const next = before && before.until > now ? { ...before, count: before.count + 1 } : { count: 1, until }
      hits.set(id, next)
      return next.count
    },
  }
}
