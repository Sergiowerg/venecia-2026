import { useEffect, useRef, useState } from 'preact/hooks'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { POIS, CATS, poiById } from '../data/pois.js'
import { TRIP } from '../data/trip.js'
import { useList, useStore, getItem, upsert } from '../lib/store.js'
import { gmaps, vibrate } from '../lib/util.js'
import { Ic, icSvg } from './Ic.jsx'
import { toast } from './Sheet.jsx'

// Teselas estándar de OpenStreetMap; el modo noche se hace con un filtro CSS
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

function icon(p, visited) {
  const c = CATS[p.cat]?.color || '#fff'
  return L.divIcon({
    className: 'pin-wrap',
    html: `<div class="pin${visited ? ' visited' : ''}" style="--c:${c}"><span>${icSvg(p.icon, 17)}</span></div>`,
    iconSize: [36, 36], iconAnchor: [18, 34], popupAnchor: [0, -30],
  })
}

export default function MapView({ params }) {
  const el = useRef(), map = useRef(), layers = useRef({}), tiles = useRef(), me = useRef(), homeM = useRef()
  const [cats, setCats] = useState(() => params.cat ? [params.cat] : Object.keys(CATS))
  const [theme, setTheme] = useState('light')
  const [locating, setLocating] = useState(false)
  useStore(s => s.items)
  const visited = Object.fromEntries(useList('visited').map(v => [v.id.replace('visited-', ''), v.v]))
  const home = getItem('place-home')

  // Crear mapa
  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, attributionControl: true, tap: true }).setView(TRIP.center, 14)
    tiles.current = L.tileLayer(TILE_URL, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m)
    m.on('contextmenu', e => { // pulsación larga = marcar casa
      if (confirm('¿Marcar aquí nuestro apartamento?')) { upsert('place', 'place-home', { ll: [e.latlng.lat, e.latlng.lng] }); toast('Casa guardada'); vibrate(20) }
    })
    map.current = m
    const ro = new ResizeObserver(() => m.invalidateSize())
    ro.observe(el.current)
    setTimeout(() => m.invalidateSize(), 60)
    return () => { ro.disconnect(); m.remove(); map.current = null }
  }, [])


  // Marcadores
  useEffect(() => {
    const m = map.current
    Object.values(layers.current).forEach(l => l.remove())
    layers.current = {}
    POIS.filter(p => cats.includes(p.cat)).forEach(p => {
      const mk = L.marker(p.ll, { icon: icon(p, visited[p.id]), riseOnHover: true }).addTo(m)
      mk.bindPopup(() => popupHtml(p, visited[p.id]), { maxWidth: 260, className: 'vad-pop' })
      layers.current[p.id] = mk
    })
  }, [cats.join(), JSON.stringify(visited)])

  useEffect(() => {
    homeM.current?.remove()
    if (home?.ll) {
      homeM.current = L.marker(home.ll, { icon: L.divIcon({ className: 'pin-wrap', html: '<div class="pin home"><span>' + icSvg('house', 18) + '</span></div>', iconSize: [40, 40], iconAnchor: [20, 38] }), zIndexOffset: 1000 })
        .bindPopup('<b>Nuestro apartamento</b><br><small>Mantén pulsado en otro punto para moverlo</small>').addTo(map.current)
    }
  }, [home?.ll?.join()])

  // Enfocar desde otras pantallas (?f=id)
  useEffect(() => {
    if (!params.f) return
    setTimeout(() => openPoi(params.f), 300)
  }, [params.f])

  function openPoi(id) {
    const m = map.current
    if (!m) return
    if (id === 'home') {
      const h = getItem('place-home')
      if (h?.ll) { m.flyTo(h.ll, 17, { duration: 0.8 }); setTimeout(() => homeM.current?.openPopup(), 850) }
      else toast('Mantén pulsado el mapa para marcar la casa')
      return
    }
    const p = poiById[id]
    if (!p) return
    if (!cats.includes(p.cat)) setCats(c => [...c, p.cat])
    m.flyTo(p.ll, 17, { duration: 0.8 })
    setTimeout(() => layers.current[id]?.openPopup(), 900)
  }

  // Clicks dentro del popup (visitado)
  useEffect(() => {
    const h = e => {
      const b = e.target.closest('[data-visit]')
      if (!b) return
      const id = b.dataset.visit
      const v = !visited[id]
      upsert('visited', 'visited-' + id, { v })
      vibrate(12); toast(v ? '¡Visitado!' : 'Desmarcado')
      map.current.closePopup()
    }
    el.current.addEventListener('click', h)
    return () => el.current?.removeEventListener('click', h)
  }, [JSON.stringify(visited)])

  function locate() {
    if (!navigator.geolocation) return toast('Sin GPS')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(pos => {
      const ll = [pos.coords.latitude, pos.coords.longitude]
      if (!me.current) me.current = L.marker(ll, { icon: L.divIcon({ className: 'pin-wrap', html: '<div class="me-dot"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }), zIndexOffset: 2000 }).addTo(map.current)
      else me.current.setLatLng(ll)
      map.current.flyTo(ll, 16, { duration: 0.8 })
      setLocating(false)
    }, () => { setLocating(false); toast('No se pudo obtener tu ubicación') }, { enableHighAccuracy: true, timeout: 12000 })
  }

  const toggle = c => { vibrate(6); setCats(cs => cs.includes(c) ? cs.filter(x => x !== c) : [...cs, c]) }

  return (
    <div class={'mapview ' + theme}>
      <div ref={el} class="map" />
      <div class="map-chips scroll-x">
        {Object.entries(CATS).map(([k, c]) => (
          <button key={k} class={'chip glass' + (cats.includes(k) ? ' on' : '')} style={{ '--c': c.color }} onClick={() => toggle(k)}><Ic name={c.icon} size={14} /> {c.label}</button>
        ))}
      </div>
      <div class="map-fabs">
        <button class="icon-btn glass" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Cambiar estilo del mapa"><Ic name="layers" size={22} /></button>
        <button class={'icon-btn glass' + (locating ? ' spin' : '')} onClick={locate} aria-label="Mi ubicación"><Ic name="locate" size={22} /></button>
      </div>
      {!home && <div class="map-hint glass">Mantén pulsado el mapa para marcar vuestro apartamento</div>}
    </div>
  )
}

function esc(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]) }

function popupHtml(p, v) {
  return `<div class="pop">
    <div class="pop-cat" style="--c:${CATS[p.cat].color}">${icSvg(CATS[p.cat].icon, 13)} ${esc(CATS[p.cat].label)}</div>
    <h3>${esc(p.name)}</h3>
    ${p.when ? `<p class="pop-when">${icSvg('calendar', 13)} ${esc(p.when)}</p>` : ''}
    <p>${esc(p.desc)}</p>
    ${p.approx ? '<p class="pop-when">' + icSvg('map-pin', 13) + ' Ubicación aproximada</p>' : ''}
    <div class="pop-act">
      <a href="${gmaps(p.ll)}" target="_blank" rel="noopener">${icSvg('navigation', 14)} Cómo llegar</a>
      ${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">${icSvg('link', 14)} Enlace</a>` : ''}
      ${p.booking ? `<a href="#/cartera?open=${p.booking}">${icSvg('ticket', 14)} Reserva</a>` : ''}
      <button data-visit="${p.id}" class="${v ? 'on' : ''}">${icSvg(v ? 'circle-check' : 'circle', 14)} Visitado</button>
    </div>
  </div>`
}
