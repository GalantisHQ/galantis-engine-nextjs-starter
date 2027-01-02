import { database } from '@/lib/database'
import { memoryStore } from './store-memory'
import { postgresStore } from './store-postgres'

/** What the sign-in keeps. An id is a hash of something that only the browser of the person holds. */
export type CodeRow = { id: string; email: string; codeHash: string; expiresAt: Date }

export interface CodeStore {
  save(row: CodeRow, now: Date): Promise<void>
  /** Counts a try first and gives the row then, so that tries at the same moment all count. Null after `max` tries, or too late. */
  countTry(id: string, max: number, now: Date): Promise<{ email: string; codeHash: string } | null>
  /** Takes the row away. True for one caller only, so that a code works once. */
  take(id: string): Promise<boolean>
  /** Counts one more for this id, and tells how many there were before `until`. */
  hit(id: string, until: Date, now: Date): Promise<number>
}

export const store: CodeStore = database ? postgresStore(database) : memoryStore()
