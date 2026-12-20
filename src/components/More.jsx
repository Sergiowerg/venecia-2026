import { navigate } from '../lib/util.js'

const ITEMS = [
  ['maletas', '🧳', 'Maletas', 'Lo que lleva cada uno y lo que falta', '#ff5d73'],
  ['tiempo', '🌊', 'Tiempo y mareas', 'Qué ponerse cada día y acqua alta', '#3fd3b5'],
  ['traductor', '🇮🇹', 'Traductor', 'Frases, voz y traducción rápida', '#7aa2ff'],
  ['islas', '🏝️', 'Murano · Torcello · Burano', 'Guía para el 24 de diciembre', '#f6c66b'],
  ['mapa', '🎄', 'Mapa navideño', 'Mercadillos, pista de hielo, luces', '#ff8a5d', { cat: 'navidad' }],
  ['ajustes', '⚙️', 'Ajustes', 'Cuenta, PIN, copias e importación', '#9fb1d1'],
]

export function More() {
  return (
    <div class="more">
      <header class="pagehead"><h1>Más</h1><p class="muted">Todo lo del viaje</p></header>
      <div class="more-grid">
        {ITEMS.map(([r, e, t, d, c, p], i) => (
          <button key={r + t} class="more-card stagger" style={`--i:${i};--c:${c}`} onClick={() => navigate(r, p)}>
            <span class="mc-e">{e}</span>
            <b>{t}</b>
            <small>{d}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
