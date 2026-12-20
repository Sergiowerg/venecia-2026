import { navigate } from '../lib/util.js'
import { Ic } from './Ic.jsx'

const ITEMS = [
  ['maletas', 'luggage', 'Maletas', 'Lo que lleva cada uno y lo que falta', '#ff5d73'],
  ['tiempo', 'waves', 'Tiempo y mareas', 'Qué ponerse cada día y acqua alta', '#3fd3b5'],
  ['traductor', 'languages', 'Traductor', 'Frases, voz y traducción rápida', '#7aa2ff'],
  ['islas', 'compass', 'Murano · Torcello · Burano', 'Guía para el 24 de diciembre', '#f6c66b'],
  ['mapa', 'tree', 'Mapa navideño', 'Mercadillos, pista de hielo, luces', '#ff8a5d', { cat: 'navidad' }],
  ['ajustes', 'settings', 'Ajustes', 'Cuenta, PIN, copias e importación', '#9fb1d1'],
]

export function More() {
  return (
    <div class="more">
      <header class="pagehead"><h1>Más</h1><p class="muted">Todo lo del viaje</p></header>
      <div class="more-grid">
        {ITEMS.map(([r, e, t, d, c, p], i) => (
          <button key={r + t} class="more-card stagger" style={`--i:${i};--c:${c}`} onClick={() => navigate(r, p)}>
            <span class="mc-e"><Ic name={e} size={26} /></span>
            <b>{t}</b>
            <small>{d}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
