import type { CodeStore } from './store'

/** `pool.query` of `pg` has this form, and so has that of most Postgres packages. */
type Database = { query(sql: string, values: unknown[]): Promise<{ rows: Record<string, unknown>[] }> }

/**
 * Run schema.sql once. Then, in store.ts, with `npm install pg`:
 *
 *   import { Pool } from 'pg'
 *   export const store = postgresStore(new Pool({ connectionString: process.env.DATABASE_URL }))
 */
export function postgresStore(db: Database): CodeStore {
  return {
    async save({ id, email, codeHash, expiresAt }, now) {
      // What has ended is of no use to anybody, so it does not stay.
      await db.query('delete from sign_in_codes where expires_at <= $1', [now])
      await db.query('delete from sign_in_limits where ends_at <= $1', [now])
      await db.query('insert into sign_in_codes (id, email, code_hash, expires_at) values ($1, $2, $3, $4)', [id, email, codeHash, expiresAt])
    },
    async countTry(id, max, now) {
      const { rows } = await db.query(
        'update sign_in_codes set tries = tries + 1 where id = $1 and tries < $2 and expires_at > $3 returning email, code_hash',
        [id, max, now],
      )
      return rows[0] ? { email: String(rows[0].email), codeHash: String(rows[0].code_hash) } : null
    },
    async take(id) {
      const { rows } = await db.query('delete from sign_in_codes where id = $1 returning id', [id])
      return rows.length === 1
    },
    async hit(id, until, now) {
      const { rows } = await db.query(
        `insert into sign_in_limits as kept (id, hits, ends_at) values ($1, 1, $2)
         on conflict (id) do update set
           hits = case when kept.ends_at <= $3 then 1 else kept.hits + 1 end,
           ends_at = case when kept.ends_at <= $3 then excluded.ends_at else kept.ends_at end
         returning hits`,
        [id, until, now],
      )
      return Number(rows[0]?.hits)
    },
  }
}
