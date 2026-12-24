import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Input: src/assets/circuits/white-outline from F1DB v2026.23.0.
const source = process.argv[2]
if (!source) throw new Error('Usage: node scripts/import-circuit-layouts.mjs <F1DB white-outline directory>')
const destination = new URL('../public/circuit-layouts/', import.meta.url)
const files = (await readdir(source)).filter(name => name.endsWith('.svg')).sort()
if (files.length !== 160) throw new Error('Unexpected circuit layout count for the pinned release')
const layouts = []

for (const file of files) {
  const id = file.slice(0, -4)
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Invalid layout ID: ${id}`)
  const raw = await readFile(join(source, file), 'utf8')
  if (!/<svg\b[^>]*width="500"[^>]*height="500"/.test(raw)) throw new Error(`Unexpected layout canvas: ${id}`)
  const paths = [...raw.matchAll(/<path\b[^>]*\/>/g)].map(match => ({
    path: match[0].match(/\bd="([^"]+)"/)?.[1],
    transform: match[0].match(/\btransform="([^"]+)"/)?.[1] ?? null,
  }))
  const path = paths[0]?.path, transform = paths[0]?.transform
  // The outlined style uses two strokes of the same path. Import geometry only.
  if (paths.length !== 2 || !path || path.length > 20_000 || !/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(path) || paths[1].path !== path || paths[1].transform !== transform) throw new Error(`Invalid or unmatched layout geometry: ${id}`)
  if (transform && !/^translate\([-+\d.eE,\s]+\)$/.test(transform)) throw new Error(`Unexpected layout transform: ${id}`)
  layouts.push({ id, path, transform })
}

await mkdir(destination, { recursive: true })
for (const { id, path, transform } of layouts) await writeFile(new URL(`${id}.json`, destination), JSON.stringify({ path, transform }) + '\n')
console.log(`Imported ${layouts.length} F1DB circuit layout geometries`)
