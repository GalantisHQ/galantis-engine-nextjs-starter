import type { UpdateStore, Yes } from './store'

/** `pool.query` of `pg` has this form, and so has that of most Postgres packages. */
type Database = { query(sql: string, values: unknown[]): Promise<{ rows: Record<string, unknown>[] }> }

/**
 * Run schema.sql once. Then, in store.ts, with `npm install pg`:
 *
 *   import { Pool } from 'pg'
 *   export const store = postgresStore(new Pool({ connectionString: process.env.DATABASE_URL }))
 */
export function postgresStore(db: Database): UpdateStore {
  async function one(where: string, value: string): Promise<Yes | null> {
    const { rows } = await db.query(`select * from order_updates where ${where} order by agreed_at desc limit 1`, [value])
    const row = rows[0]
    if (!row) return null
    const { id, order_ref: order, phone, words, place, agreed_at: at } = row as Record<string, string>
    return { id, order, phone, words, place, at: new Date(at) }
  }

  return {
    async saveYes({ id, order, phone, words, place, at }) {
      const columns = 'id, order_ref, phone, words, place, agreed_at'
      await db.query(`insert into order_updates (${columns}) values ($1, $2, $3, $4, $5, $6)`, [id, order, phone, words, place, at])
    },
    yesOf: (order) => one('order_ref = $1', order),
    async saveMessage(yesId, messageId) {
      await db.query('update order_updates set message_id = $2 where id = $1', [yesId, messageId])
    },
    find: (id) => one('(id = $1 or message_id = $1)', id),
    async isDone(event) {
      const { rows } = await db.query('select id from order_update_events where id = $1', [event])
      return rows.length > 0
    },
    async done(event) {
      await db.query('insert into order_update_events (id) values ($1) on conflict do nothing', [event])
    },
  }
}
