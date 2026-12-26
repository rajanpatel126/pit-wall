import 'server-only'
import postgres from 'postgres'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { DbParameter, DbQuery, LeagueDatabase } from './league-store'

let database: Promise<LeagueDatabase> | null = null
// Keep one embedded database connection across Next.js development module reloads.
const localState = globalThis as typeof globalThis & { pitWallLocalLeagueDatabase?: Promise<LeagueDatabase> }

export function localLeagueMode(hostname: string): boolean {
  return !process.env.DATABASE_URL && process.env.PREDICTION_LOCAL_DB === 'true' && process.env.VERCEL !== '1' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
}

async function embeddedDatabase(): Promise<LeagueDatabase> {
  const { PGlite } = await import('@electric-sql/pglite')
  const directory = join(process.cwd(), '.local-data', 'predictions')
  await mkdir(directory, { recursive: true })
  const db = new PGlite(directory)
  try {
    await db.exec(await readFile(join(process.cwd(), 'db', '001_prediction_leagues.sql'), 'utf8'))
    await db.exec(await readFile(join(process.cwd(), 'db', '002_calls.sql'), 'utf8'))
  } catch (error) {
    await db.close()
    throw error
  }
  const wrap = (client: { query<T>(statement: string, params?: DbParameter[]): Promise<{ rows: T[] }> }): DbQuery => ({
    async query<T extends object>(statement: string, params: DbParameter[] = []): Promise<T[]> {
      return (await client.query<T>(statement, params)).rows
    },
  })
  return { ...wrap(db), transaction: work => db.transaction(tx => work(wrap(tx))) }
}

async function hostedDatabase(connection: string): Promise<LeagueDatabase> {
  const url = new URL(connection)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  const sql = postgres(url.href, { max: 1, idle_timeout: 20, connect_timeout: 8, prepare: false, ssl: local ? false : { rejectUnauthorized: true } })
  try {
    // A visitor without a session otherwise receives configured:true before any SQL runs.
    await sql.unsafe('SELECT 1 FROM pw_sessions, pw_leagues, pw_members, pw_rounds, pw_predictions, pw_rate_limits LIMIT 0')
  } catch (error) {
    await sql.end({ timeout: 1 })
    throw error
  }
  const wrap = (client: typeof sql | postgres.TransactionSql): DbQuery => ({
    async query<T extends object>(statement: string, params: DbParameter[] = []): Promise<T[]> {
      const rows = await client.unsafe(statement, params)
      return Array.from(rows) as T[]
    },
  })
  return {
    ...wrap(sql),
    async transaction<T>(work: (tx: DbQuery) => Promise<T>): Promise<T> {
      return await sql.begin(tx => work(wrap(tx))) as T
    },
  }
}

export async function leagueDatabase(hostname: string): Promise<LeagueDatabase | null> {
  if (!process.env.DATABASE_URL) {
    if (!localLeagueMode(hostname)) return null
    if (!localState.pitWallLocalLeagueDatabase) localState.pitWallLocalLeagueDatabase = embeddedDatabase().catch(error => { delete localState.pitWallLocalLeagueDatabase; throw error })
    return localState.pitWallLocalLeagueDatabase
  }
  if (!database) {
    database = hostedDatabase(process.env.DATABASE_URL).catch(error => {
      database = null
      throw error
    })
  }
  return database
}
