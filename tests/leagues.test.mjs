import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { cleanName, createLeague, getMembership, hashSecret, joinLeague, limitMutation, listLeagues, readLeague, renewSession, rotateInvite, savePrediction, scorePodium, validPodium, validSession } from '../src/lib/league-store.ts'

test('podium scoring and validation are deterministic', () => {
  assert.equal(scorePodium(['VER', 'ANT', 'NOR'], ['VER', 'NOR', 'ANT']), 5)
  assert.equal(scorePodium(['VER', 'ANT', 'NOR'], ['VER', 'ANT', 'NOR']), 9)
  assert.equal(scorePodium(['HAM', 'LEC', 'RUS'], ['VER', 'ANT', 'NOR']), 0)
  assert.equal(validPodium(['VER', 'VER', 'NOR']), false)
  assert.throws(() => cleanName('a\nb', 20), /name/)
})

test('PostgreSQL schema enforces invitations, membership, concealed picks, and deadlines', async () => {
  const pg = new PGlite()
  try {
    await pg.exec(await readFile(new URL('../db/001_prediction_leagues.sql', import.meta.url), 'utf8'))
    const wrap = client => ({ query: async (statement, params = []) => (await client.query(statement, params)).rows })
    const db = { ...wrap(pg), transaction: work => pg.transaction(tx => work(wrap(tx))) }
    const bucket = hashSecret('test-rate-bucket')
    await limitMutation(db, bucket, 2)
    await limitMutation(db, bucket, 2)
    await assert.rejects(limitMutation(db, bucket, 2), /Too many requests/)
    const created = await createLeague(db, undefined, 'Friends', 'Alice', 2027)
    assert.equal(created.invite.length, 22)
    const ownerHash = await validSession(db, created.token)
    assert.equal(ownerHash, hashSecret(created.token))
    assert.equal((await listLeagues(db, ownerHash)).length, 1)

    const joined = await joinLeague(db, undefined, created.invite, 'Bob')
    const memberHash = await validSession(db, joined.token)
    assert.notEqual(ownerHash, memberHash)
    assert.equal((await getMembership(db, memberHash, created.leagueId)).owner, false)
    assert.equal((await getMembership(db, ownerHash, created.leagueId)).owner, true)
    await assert.rejects(getMembership(db, '0'.repeat(64), created.leagueId), /not found/)
    await assert.rejects(rotateInvite(db, memberHash, created.leagueId), /access denied/)

    const future = new Date(Date.now() + 60 * 60_000).toISOString()
    await savePrediction(db, ownerHash, created.leagueId, 1, future, ['VER', 'ANT', 'NOR'])
    await savePrediction(db, memberHash, created.leagueId, 1, future, ['NOR', 'VER', 'ANT'])
    assert.equal((await readLeague(db, ownerHash, created.leagueId)).picks.length, 1)
    assert.equal((await readLeague(db, memberHash, created.leagueId)).picks.length, 1)
    await assert.rejects(savePrediction(db, ownerHash, created.leagueId, 1, future, ['VER', 'VER', 'NOR']), /Invalid prediction/)

    const past = new Date(Date.now() - 60_000).toISOString()
    await assert.rejects(savePrediction(db, ownerHash, created.leagueId, 1, past, ['HAM', 'LEC', 'RUS']), /locked/)
    assert.equal((await readLeague(db, memberHash, created.leagueId)).picks.length, 2)
    await assert.rejects(savePrediction(db, ownerHash, created.leagueId, 1, future, ['HAM', 'LEC', 'RUS']), /locked/)

    const rotated = await rotateInvite(db, ownerHash, created.leagueId)
    await assert.rejects(joinLeague(db, undefined, created.invite, 'Charlie'), /Invalid invitation/)
    const newcomer = await joinLeague(db, undefined, rotated, 'Charlie')
    assert.equal(newcomer.leagueId, created.leagueId)
    // Creating a league consumes the same membership quota as joining one.
    for (let i = 1; i < 20; i++) {
      const extra = await createLeague(db, undefined, `League ${i}`, `Owner ${i}`, 2027)
      await joinLeague(db, joined.token, extra.invite, 'Bob')
    }
    assert.equal((await listLeagues(db, memberHash)).length, 20)
    await assert.rejects(createLeague(db, joined.token, 'Over limit', 'Bob', 2027), /membership limit/)

    assert.equal(await renewSession(db, ownerHash), false)
    await db.query("UPDATE pw_sessions SET expires_at = now() + interval '30 days' WHERE token_hash = $1", [ownerHash])
    assert.equal(await renewSession(db, ownerHash), true)
    assert.equal(await renewSession(db, ownerHash), false)
    assert.equal(await validSession(db, created.token), ownerHash)
    await db.query("UPDATE pw_sessions SET expires_at = now() - interval '1 day' WHERE token_hash = $1", [ownerHash])
    assert.equal(await renewSession(db, ownerHash), false)
    assert.equal(await validSession(db, created.token), null)
    await assert.rejects(getMembership(db, ownerHash, created.leagueId), /not found/)
  } finally { await pg.close() }
})
