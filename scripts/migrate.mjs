import { readFile } from 'node:fs/promises'
import postgres from 'postgres'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required to run migrations.')
  process.exit(1)
}

const url = new URL(process.env.DATABASE_URL)
const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
const sql = postgres(url.href, { max: 1, connect_timeout: 10, ssl: local ? false : { rejectUnauthorized: true } })

try {
  await sql.begin(async tx => {
    for (const file of ['001_prediction_leagues.sql', '002_calls.sql']) {
      const migration = await readFile(new URL('../db/' + file, import.meta.url), 'utf8')
      await tx.unsafe(migration).simple()
    }
  })
  console.log('Prediction league schema is ready.')
} catch {
  console.error('Database migration failed. Check database access and connection configuration.')
  process.exitCode = 1
} finally {
  await sql.end()
}
