import { navigate } from '../lib/util.js'
import { Ic } from './Ic.jsx'

const ITEMS = [
  ['album', 'images', 'Álbum privado', 'Vuestras fotos y vídeos, cifrados', '#a8342a', null, 'hero'],
  ['islas', 'compass', 'Murano · Torcello · Burano', 'Guía para el 24 de diciembre', '#b8862b', null, 'burano'],
  ['mapa', 'tree', 'Mapa navideño', 'Mercadillos, pista de hielo, luces', '#b5552f', { cat: 'navidad' }, 'natale'],
  ['tiempo', 'waves', 'Tiempo y mareas', 'Qué ponerse cada día y acqua alta', '#2f6f73', null, 'acqua'],
  ['traductor', 'languages', 'Traductor', 'Frases, voz y traducción rápida', '#27406b', null, 'rialto'],
  ['maletas', 'luggage', 'Maletas', 'Lo que lleva cada uno y lo que falta', '#a8342a'],
  ['ajustes', 'settings', 'Ajustes', 'Cuenta, PIN, copias e importación', '#7a7265'],
]

export function More() {
  return (
    <div class="more">
      <header class="pagehead"><h1>Más</h1><p>todo lo del viaje</p></header>
      <div class="more-grid">
        {ITEMS.map(([r, e, t, d, c, p, img], i) => (
          <button key={r + t} class="more-card stagger" style={`--i:${i};--c:${c}`} onClick={() => navigate(r, p || undefined)}>
            <span class="mc-e">{img ? <img src={`art/${img}.webp`} alt="" loading="lazy" width="64" height="64" /> : <Ic name={e} size={24} />}</span>
            <b>{t}</b>
            <small>{d}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
