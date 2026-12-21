// Genera los PNG de la app a partir de public/icon.svg (npm run icons)
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const svg = await readFile(new URL('../public/icon.svg', import.meta.url))
const out = p => fileURLToPath(new URL('../public/' + p, import.meta.url))

await sharp(svg).resize(192, 192).png().toFile(out('icon-192.png'))
await sharp(svg).resize(512, 512).png().toFile(out('icon-512.png'))
await sharp(svg).resize(180, 180).png().toFile(out('apple-touch-icon.png'))
// Maskable: con margen de seguridad y fondo completo
const inner = await sharp(svg).resize(400, 400).png().toBuffer()
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#f3ecdf' } })
  .composite([{ input: inner, left: 56, top: 56 }]).png().toFile(out('icon-maskable-512.png'))
console.log('Iconos generados')
