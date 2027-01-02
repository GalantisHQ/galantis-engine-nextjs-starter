import type { LinkStore } from './store'

/** `pool.query` of `pg` has this form, and so has that of most Postgres packages. */
type Database = { query(sql: string, values: unknown[]): Promise<{ rows: Record<string, unknown>[] }> }

/**
 * Run schema.sql once. Then, in store.ts, with `npm install pg`:
 *
 *   import { Pool } from 'pg'
 *   export const store = postgresStore(new Pool({ connectionString: process.env.DATABASE_URL }))
 */
export function postgresStore(db: Database): LinkStore {
  return {
    async save({ id, email, expiresAt }, now) {
      // What has ended is of no use to anybody, so it does not stay.
      await db.query('delete from reset_links where expires_at <= $1', [now])
      await db.query('delete from reset_limits where ends_at <= $1', [now])
      await db.query('insert into reset_links (id, email, expires_at) values ($1, $2, $3)', [id, email, expiresAt])
    },
    async take(id, now) {
      const { rows } = await db.query('delete from reset_links where id = $1 and expires_at > $2 returning email', [id, now])
      if (!rows[0]) return null
      await db.query('delete from reset_links where email = $1', [rows[0].email])
      return String(rows[0].email)
    },
    async hit(id, until, now) {
      const { rows } = await db.query(
        `insert into reset_limits as kept (id, hits, ends_at) values ($1, 1, $2)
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
