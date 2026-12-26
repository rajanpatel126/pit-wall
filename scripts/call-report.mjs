import postgres from 'postgres'
import { calendar2027 } from '../src/lib/schedule-2027.ts'

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in the process environment.')
const sql = postgres(process.env.DATABASE_URL, { max: 1, ssl: { rejectUnauthorized: true }, connect_timeout: 10 })
try {
  const calls = await sql`SELECT slug, count(*)::int AS calls, count(revealed_at)::int AS reveals
    FROM pw_calls GROUP BY slug ORDER BY slug`
  const challenges = await sql`SELECT slug, count(*)::int AS challenges, count(answered_at)::int AS answered
    FROM pw_challenges GROUP BY slug ORDER BY slug`
  console.table(calls)
  console.table(challenges)
  const weekends = calendar2027.filter(race => Date.parse(race.date) < Date.now())
  for (const [i, race] of weekends.entries()) {
    const previous = weekends[i - 1]
    const [totals] = await sql`SELECT count(*)::int AS calls,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM pw_weekend_calls prior
        WHERE prior.season = current_call.season AND prior.round = ${Number(previous?.round ?? 0)}
          AND prior.session_hash = current_call.session_hash))::int AS returning
      FROM pw_weekend_calls current_call WHERE season = 2027 AND round = ${Number(race.round)}`
    const [visits] = await sql`SELECT count(*)::int AS dashboard_visits,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM pw_weekend_visits prior
        WHERE prior.season = v.season AND prior.round = ${Number(previous?.round ?? 0)}
          AND prior.session_hash = v.session_hash))::int AS returning_visitors
      FROM pw_weekend_visits v WHERE season = 2027 AND round = ${Number(race.round)}`
    console.log(race.raceName, { ...totals, ...visits })
  }
  const [reports] = await sql`SELECT count(*)::int AS reported_names FROM pw_name_reports r JOIN pw_members m
    ON m.id = r.target AND m.display_name = r.nickname`
  console.log('Active name reports', reports.reported_names)
} catch {
  console.error('Could not read aggregate metrics. Check the connection and migration.')
  process.exitCode = 1
} finally {
  await sql.end()
}
