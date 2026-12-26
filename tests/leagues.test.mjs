import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { enrollGlobal, removeMembership } from '../src/lib/league-store.ts'
import { compareCalls, createChallenge, history, recordCall } from '../src/lib/call-store.ts'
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
    await pg.exec(await readFile(new URL('../db/002_calls.sql', import.meta.url), 'utf8'))
    const wrap = client => ({ query: async (statement, params = []) => (await client.query(statement, params)).rows })
    const db = { ...wrap(pg), transaction: work => pg.transaction(tx => work(wrap(tx))) }
    const first = await enrollGlobal(db, undefined, 2027)
    const second = await enrollGlobal(db, undefined, 2027)
    const third = await enrollGlobal(db, undefined, 2027)
    const slug = 'silverstone-2024-lap-38'
    assert.deepEqual((await recordCall(db, first.hash, slug, 0)).votes, [1, 0])
    const challenge = await createChallenge(db, first.hash, slug)
    assert.equal((await compareCalls(db, first.hash, slug, challenge)).other, null)
    assert.equal(await compareCalls(db, second.hash, slug, challenge), undefined)
    const answer = await recordCall(db, second.hash, slug, 1, challenge)
    assert.deepEqual(answer.votes, [1, 1])
    assert.equal(answer.challenge.other, 0)
    assert.equal((await recordCall(db, first.hash, slug, 1, challenge)).choice, 0)
    assert.equal((await compareCalls(db, first.hash, slug, challenge)).other, 1)
    assert.equal((await recordCall(db, third.hash, slug, 0, challenge)).challenge, undefined)
    assert.equal((await history(db, third.hash))[0].challenge, null)
    assert.equal(first.leagueId, second.leagueId)
    const again = await enrollGlobal(db, first.token, 2027)
    assert.equal(again.hash, first.hash)
    const board = await readLeague(db, first.hash, first.leagueId)
    assert.equal(board.league.name, 'PIT-League')
    assert.equal(board.league.owner, false)
    assert.equal(board.members.length, 3)
    assert.notEqual(board.members[0].displayName, board.members[1].displayName)
    assert.equal(board.picks.length, 0)
    await assert.rejects(removeMembership(db, first.hash, first.leagueId, 'leave', 'PIT-League'), /permissions/)
    await assert.rejects(removeMembership(db, first.hash, first.leagueId, 'delete', 'PIT-League'), /permissions/)
    await assert.rejects(createLeague(db, first.token, 'pit-league', 'Alice', 2027), /reserved/)
    const privateLeague = await createLeague(db, first.token, 'Friends', 'Alex', 2027)
    await joinLeague(db, second.token, privateLeague.invite, 'Alex')
    const duplicateNames = await readLeague(db, first.hash, privateLeague.leagueId)
    assert.notEqual(duplicateNames.members[0].displayName, duplicateNames.members[1].displayName)
    await assert.rejects(removeMembership(db, second.hash, privateLeague.leagueId, 'delete', 'Friends'), /permissions/)
    await assert.rejects(removeMembership(db, first.hash, privateLeague.leagueId, 'delete', 'Wrong'), /permissions/)
    await assert.rejects(removeMembership(db, first.hash, privateLeague.leagueId, 'leave', 'Friends'), /permissions/)
    await removeMembership(db, second.hash, privateLeague.leagueId, 'leave', 'Friends')
    await removeMembership(db, first.hash, privateLeague.leagueId, 'delete', 'Friends')
    await assert.rejects(joinLeague(db, second.token, privateLeague.invite, 'Alex'), /Invalid invitation/)
    assert.equal((await listLeagues(db, first.hash)).length, 1)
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
    await db.query("UPDATE pw_predictions SET updated_at = now() - interval '2 minutes' WHERE league_id = $1 AND member_id = $2", [created.leagueId, (await getMembership(db, memberHash, created.leagueId)).memberId])
    await assert.rejects(savePrediction(db, ownerHash, created.leagueId, 1, future, ['VER', 'VER', 'NOR']), /Invalid prediction/)

    const past = new Date(Date.now() - 60_000).toISOString()
    await assert.rejects(savePrediction(db, ownerHash, created.leagueId, 1, past, ['HAM', 'LEC', 'RUS']), /locked/)
    // A corrected start time invalidates predictions submitted after the new deadline.
    const eligible = (await readLeague(db, ownerHash, created.leagueId)).picks
    assert.equal(eligible.length, 1)
    assert.deepEqual(eligible[0].podium, ['NOR', 'VER', 'ANT'])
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
