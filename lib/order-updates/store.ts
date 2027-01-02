import { database } from '@/lib/database'
import { memoryStore } from './store-memory'
import { postgresStore } from './store-postgres'

/** One yes, as the person gave it. The id is random and says nothing about a person, so it can stand on a button. */
export type Yes = { id: string; order: string; phone: string; words: string; place: string; at: Date }

export interface UpdateStore {
  /** Adds a yes. The older ones of the same order stay, for they are your proof. */
  saveYes(yes: Yes): Promise<void>
  /** The newest yes of this order, or null. */
  yesOf(order: string): Promise<Yes | null>
  /** Keeps which message went out on this yes. */
  saveMessage(yesId: string, messageId: string): Promise<void>
  /** The yes with this id, or the one behind the message with this id. */
  find(id: string): Promise<Yes | null>
  /** True when `done` was called for this event. */
  isDone(event: string): Promise<boolean>
  done(event: string): Promise<void>
}

export const store: UpdateStore = database ? postgresStore(database) : memoryStore()
