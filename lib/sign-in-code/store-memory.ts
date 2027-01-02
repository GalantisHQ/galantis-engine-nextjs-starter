import type { CodeRow, CodeStore } from './store'

type Kept = { codes: Map<string, CodeRow & { tries: number }>; hits: Map<string, { count: number; until: Date }> }

/** In the memory of one server, for your own machine and for tests. */
export function memoryStore(): CodeStore {
  // Two servers would not see each other's codes, and a restart would lose the limits.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The sign-in codes are kept in memory. Use lib/sign-in-code/store-postgres.ts in production.')
  }
  // Next.js loads a file again after each change, and the codes outlive that.
  const all = globalThis as { signInCodes?: Kept }
  const { codes, hits } = (all.signInCodes ??= { codes: new Map(), hits: new Map() })

  return {
    async save(row) {
      codes.set(row.id, { ...row, tries: 0 })
    },
    async countTry(id, max, now) {
      const row = codes.get(id)
      if (!row || row.tries >= max || row.expiresAt <= now) return null
      row.tries += 1
      return row
    },
    async take(id) {
      return codes.delete(id)
    },
    async hit(id, until, now) {
      const before = hits.get(id)
      const next = before && before.until > now ? { ...before, count: before.count + 1 } : { count: 1, until }
      hits.set(id, next)
      return next.count
    },
  }
}
