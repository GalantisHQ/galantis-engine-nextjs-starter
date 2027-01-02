import { database } from '@/lib/database'
import { memoryStore } from './store-memory'
import { postgresStore } from './store-postgres'

/** One link that was sent. The id is a hash of what stands in the link. */
export type LinkRow = { id: string; email: string; expiresAt: Date }

export interface LinkStore {
  save(row: LinkRow, now: Date): Promise<void>
  /** Takes every link of this person away and gives the address, to one caller only. Null when the link is gone or too late. */
  take(id: string, now: Date): Promise<string | null>
  /** Counts one more for this id, and tells how many there were before `until`. */
  hit(id: string, until: Date, now: Date): Promise<number>
}

export const store: LinkStore = database ? postgresStore(database) : memoryStore()
