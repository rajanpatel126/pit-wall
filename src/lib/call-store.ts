import { randomUUID } from 'node:crypto'
import type { DbQuery, LeagueDatabase } from './league-store'

export interface CallSummary {
  choice: number
  votes: number[]
  challenge?: { id: string; other: number | null; mine: boolean }
}

export async function history(db: DbQuery, hash: string) {
  return db.query<{ slug: string; choice: number; answered_at: string; challenge: string | null }>(
    `SELECT p.slug, p.choice, p.answered_at, (SELECT c.id FROM pw_challenges c
      WHERE c.slug = p.slug AND (c.creator = $1 OR c.opponent = $1)
      ORDER BY c.created_at DESC LIMIT 1) AS challenge
      FROM pw_calls p WHERE p.session_hash = $1 ORDER BY p.answered_at DESC`, [hash])
}

export async function compareCalls(db: DbQuery, hash: string, slug: string, id: string) {
  const [match] = await db.query<{ mine: boolean; other: number | null }>(`SELECT c.creator = $3 AS mine, p.choice AS other
    FROM pw_challenges c LEFT JOIN pw_calls p ON p.slug = c.slug AND p.session_hash = CASE WHEN c.creator = $3 THEN c.opponent ELSE c.creator END
    WHERE c.id = $1 AND c.slug = $2 AND $3 IN (c.creator, c.opponent)`, [id, slug, hash])
  return match ? { id, ...match } : undefined
}

export async function recordCall(db: LeagueDatabase, hash: string, slug: string, choice: number, challengeId?: string): Promise<CallSummary> {
  return db.transaction(async tx => {
    await tx.query(`INSERT INTO pw_calls (session_hash, slug, choice) VALUES ($1, $2, $3)
      ON CONFLICT (session_hash, slug) DO NOTHING`, [hash, slug, choice])
    const [saved] = await tx.query<{ choice: number }>('SELECT choice FROM pw_calls WHERE session_hash = $1 AND slug = $2', [hash, slug])
    const counts = await tx.query<{ choice: number; count: number }>('SELECT choice, count(*)::int AS count FROM pw_calls WHERE slug = $1 GROUP BY choice', [slug])
    const votes = [0, 0]
    for (const row of counts) votes[row.choice] = row.count
    const result: CallSummary = { choice: saved.choice, votes }
    if (challengeId) {
      await tx.query(`UPDATE pw_challenges SET opponent = $3, answered_at = now()
        WHERE id = $1 AND slug = $2 AND creator <> $3 AND opponent IS NULL`, [challengeId, slug, hash])
      result.challenge = await compareCalls(tx, hash, slug, challengeId)
    }
    return result
  })
}

export async function createChallenge(db: DbQuery, hash: string, slug: string) {
  const id = randomUUID()
  const rows = await db.query(`INSERT INTO pw_challenges (id, creator, slug)
    SELECT $1, session_hash, slug FROM pw_calls WHERE session_hash = $2 AND slug = $3 RETURNING id`, [id, hash, slug])
  return rows.length ? id : null
}

export async function markRevealed(db: DbQuery, hash: string, slug: string) {
  await db.query('UPDATE pw_calls SET revealed_at = now() WHERE session_hash = $1 AND slug = $2 AND revealed_at IS NULL', [hash, slug])
}
