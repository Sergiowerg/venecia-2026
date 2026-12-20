import { TRIP } from '../data/trip.js'

// Hora de Venecia (Europe/Rome) independiente de la zona del móvil
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
export function romeNow(d = new Date()) {
  const p = Object.fromEntries(fmt.formatToParts(d).map(x => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` }
}

// Fecha absoluta para (día, hora) en Venecia (diciembre = CET, UTC+1)
export function romeDate(day, time = '00:00') {
  return new Date(`${day}T${time || '00:00'}:00+01:00`)
}

export const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m }

export function countdown(target, now = Date.now()) {
  let s = Math.max(0, Math.floor((target - now) / 1000))
  const d = Math.floor(s / 86400); s -= d * 86400
  const h = Math.floor(s / 3600); s -= h * 3600
  const m = Math.floor(s / 60); s -= m * 60
  return { d, h, m, s }
}

export function human(mins) {
  if (mins < 1) return 'ahora'
  if (mins < 60) return `en ${mins} min`
  const h = Math.floor(mins / 60), m = mins % 60
  if (h < 24) return `en ${h} h${m ? ` ${m} min` : ''}`
  const d = Math.floor(h / 24)
  return `en ${d} día${d > 1 ? 's' : ''}`
}

export const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
export function dayLabel(day) {
  const d = romeDate(day, '12:00')
  return `${DOW[d.getUTCDay()]} ${d.getUTCDate()} dic`
}

export function tripPhase(now = new Date()) {
  const start = new Date(TRIP.start), end = new Date(TRIP.end)
  if (now < start) return 'before'
  if (now > end) return 'after'
  return 'during'
}

export const gmaps = ([lat, lng]) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`

export function vibrate(p = 12) { try { navigator.vibrate?.(p) } catch {} }

export function navigate(route, params) {
  const q = params ? '?' + new URLSearchParams(params).toString() : ''
  location.hash = '#/' + route + q
}
