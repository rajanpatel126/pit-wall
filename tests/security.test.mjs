import assert from 'node:assert/strict'
import test from 'node:test'
import { safeNewsUrl } from '../src/lib/safe-url.ts'
import { readBoundedText } from '../src/lib/bounded-response.ts'
import { getAccentColour, teamFromConstructorId } from '../src/lib/teams.ts'

test('news URLs require HTTPS and a known hostname', () => {
  assert.equal(safeNewsUrl('https://www.motorsport.com/f1/story/'), 'https://www.motorsport.com/f1/story/')
  assert.equal(safeNewsUrl('https://cdn.motorsportimages.com/photo.jpg', true), 'https://cdn.motorsportimages.com/photo.jpg')
  for (const url of ['javascript:alert(1)', 'http://motorsport.com', 'https://motorsport.com.evil.example', 'https://evil.example@motorsport.com', 'https://motorsport.com:444/', 'data:text/html,hello']) {
    assert.equal(safeNewsUrl(url), null)
  }
})

test('upstream bodies are bounded by header and actual byte count', async () => {
  assert.equal(await readBoundedText(new Response('hello'), 5), 'hello')
  await assert.rejects(readBoundedText(new Response('too large'), 3), /size limit/)
  await assert.rejects(readBoundedText(new Response('small', { headers: { 'content-length': '100' } }), 10), /size limit/)
})

test('team lookup ignores prototype properties', () => {
  assert.equal(getAccentColour('__proto__'), '#E30118')
  assert.equal(teamFromConstructorId('constructor'), undefined)
  assert.equal(teamFromConstructorId('red_bull').id, 'redbull')
})
