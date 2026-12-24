import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import test from 'node:test'
import { calendar2027 } from '../src/lib/schedule-2027.ts'

test('the current calendar has locally bundled circuit photos with credits', async () => {
  const manifest = JSON.parse(await readFile(new URL('../src/lib/circuit-photos.json', import.meta.url), 'utf8'))
  const directory = new URL('../public/images/circuits/', import.meta.url)
  const files = (await readdir(directory)).filter(file => /\.(webp|jpe?g|avif)$/i.test(file))
  assert.deepEqual(files.sort(), Object.values(manifest).map(photo => photo.file).sort())
  for (const { Circuit } of calendar2027) assert.ok(manifest[Circuit.circuitId], Circuit.circuitId)
  for (const [id, photo] of Object.entries(manifest)) {
    assert.ok(photo.alt && (photo.publisher || photo.author), id)
    assert.equal(new URL(photo.source).protocol, 'https:', id)
    if (!photo.publisher || photo.license || photo.licenseUrl) {
      assert.ok(photo.author && photo.license, id)
      assert.equal(new URL(photo.licenseUrl).protocol, 'https:', id)
    }
    const image = await readFile(new URL(photo.file, directory))
    if (photo.file.endsWith('.webp')) assert.equal(image.toString('ascii', 8, 12), 'WEBP', id)
    else if (photo.file.endsWith('.avif')) assert.equal(image.toString('ascii', 4, 12), 'ftypavif', id)
    else assert.equal(image.toString('hex', 0, 3), 'ffd8ff', id)
  }
})
