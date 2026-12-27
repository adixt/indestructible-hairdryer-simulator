import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join, basename } from 'node:path'

let startup = 0,
  rapier = 0
for (const entry of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const file = join(entry.parentPath, entry.name)
  const bytes = gzipSync(readFileSync(file)).length
  if (/^rapier-.*\.js$/.test(basename(file))) rapier += bytes
  else startup += bytes
}
console.log('gzip: aplikacja ' + startup + ' B, Rapier z WASM ' + rapier + ' B')
if (!rapier || startup >= 400000) throw Error('Sprawdź podział paczek i limit 400 kB gzip.')
