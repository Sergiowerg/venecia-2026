// Prepara los recursos de icono y pantalla de arranque de Android a partir de public/icon.svg
// y luego ejecuta @capacitor/assets (npm run android:assets).
import sharp from 'sharp'
import { readFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const src = (await readFile(new URL('../public/icon.svg', import.meta.url), 'utf8'))
const dir = new URL('../assets/', import.meta.url)
await mkdir(dir, { recursive: true })
const out = p => fileURLToPath(new URL(p, dir))

const full = src.replace('rx="112"', 'rx="0"')                       // icono cuadrado (Android lo recorta)
const fg = src.replace(/<rect width="512" height="512" rx="112" fill="url\(#bg\)"\/>/, '')  // solo el dibujo
const bg = src.replace(/<circle[\s\S]*<\/svg>/, '</svg>').replace('rx="112"', 'rx="0"')     // solo el degradado

await sharp(Buffer.from(full)).resize(1024, 1024).png().toFile(out('icon-only.png'))
await sharp(Buffer.from(bg)).resize(1024, 1024).png().toFile(out('icon-background.png'))
// Primer plano dentro de la zona segura (≈66 %) para iconos adaptativos
const fgPng = await sharp(Buffer.from(fg)).resize(700, 700).png().toBuffer()
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: fgPng, left: 162, top: 150 }]).png().toFile(out('icon-foreground.png'))
// Pantalla de arranque: fondo azul noche con el icono centrado
const logo = await sharp(Buffer.from(src)).resize(620, 620).png().toBuffer()
for (const name of ['splash.png', 'splash-dark.png']) {
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: '#0b1430' } })
    .composite([{ input: logo, left: 1056, top: 1056 }]).png().toFile(out(name))
}
console.log('Recursos de Android listos en assets/')
