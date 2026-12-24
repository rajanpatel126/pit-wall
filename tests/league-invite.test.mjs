import assert from 'node:assert/strict'
import test from 'node:test'
import { inviteFromFragment, leagueInvitePath } from '../src/lib/league-invite.ts'

test('invitation links use a strict fragment with no query parameters', () => {
  const code = 'AbCdEf0123456789_-WxYz'
  const url = new URL(leagueInvitePath(code), 'https://example.com')
  assert.equal(url.pathname, '/')
  assert.equal(url.search, '')
  assert.equal(inviteFromFragment(url.hash), code)
  for (const input of ['#predictions', '#invite=', '#invite=short', `#invite=${code}&extra=true`, `?invite=${code}`, '#invite=../../api/leagues']) assert.equal(inviteFromFragment(input), null)
  assert.throws(() => leagueInvitePath('invalid?code'), /Invalid invitation/)
})
