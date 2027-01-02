import { Pool } from 'pg'

/** Set DATABASE_URL and the three stores keep what they know in Postgres. Without it they keep it in memory, which a production build refuses. */
export const database = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null
