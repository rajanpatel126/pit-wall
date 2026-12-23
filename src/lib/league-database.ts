import 'server-only'
import postgres from 'postgres'
import type { DbParameter, DbQuery, LeagueDatabase } from './league-store'

let database: LeagueDatabase | null = null

export function leagueDatabase(): LeagueDatabase | null {
  if (!process.env.DATABASE_URL) return null
  if (database) return database
  const url = new URL(process.env.DATABASE_URL)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  const sql = postgres(url.href, { max: 1, idle_timeout: 20, connect_timeout: 8, prepare: false, ssl: local ? false : { rejectUnauthorized: true } })
  const wrap = (client: typeof sql | postgres.TransactionSql): DbQuery => ({
    async query<T extends object>(statement: string, params: DbParameter[] = []): Promise<T[]> {
      const rows = await client.unsafe(statement, params)
      return Array.from(rows) as T[]
    },
  })
  database = {
    ...wrap(sql),
    async transaction<T>(work: (tx: DbQuery) => Promise<T>): Promise<T> {
      return await sql.begin(tx => work(wrap(tx))) as T
    },
  }
  return database
}
