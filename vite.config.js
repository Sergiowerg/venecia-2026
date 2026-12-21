import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import { VitePWA } from 'vite-plugin-pwa'

// En GitHub Pages la app vive en /<repo>/ ; el workflow pasa BASE_PATH.
const base = process.env.BASE_PATH || '/'

// Política de seguridad de contenido: solo se puede cargar código de la propia app y
// hablar con los servicios que usa (Firebase, Open-Meteo, MyMemory y las teselas de OSM).
// Bloquea scripts inyectados, iframes y envíos a terceros. Solo en el build (en desarrollo rompería la recarga).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://api.open-meteo.com https://marine-api.open-meteo.com https://api.mymemory.translated.net https://tile.openstreetmap.org",
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')
const csp = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: html => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`),
}

// `vite build --mode android` genera la versión para la app nativa (sin service worker).
export default defineConfig(({ mode }) => ({
  base: mode === 'android' ? '/' : base,
  plugins: [
    preact(),
    csp,
    VitePWA({
      disable: mode === 'android',
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Venezia a due',
        short_name: 'Venezia',
        description: 'Nuestro viaje a Venecia · 23–26 dic',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f3ecdf',
        theme_color: '#f3ecdf',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webp}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // Teselas del mapa: disponibles sin conexión una vez vistas
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'tiles', expiration: { maxEntries: 800, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: /^https:\/\/(api|marine-api)\.open-meteo\.com\/.*/,
            handler: 'NetworkFirst',
            options: { cacheName: 'meteo', networkTimeoutSeconds: 6, expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 3 } },
          },
        ],
      },
    }),
  ],
  build: { target: 'es2020', cssCodeSplit: false },
}))
