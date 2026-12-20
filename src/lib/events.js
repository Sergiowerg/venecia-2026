import { list } from './store.js'
import { romeDate, toMin } from './util.js'

export const BOOK_TYPES = {
  flight: { label: 'Vuelo', icon: 'plane', color: '#7aa2ff' },
  bus: { label: 'Bus', icon: 'bus', color: '#3fd3b5' },
  boat: { label: 'Barco / góndola', icon: 'sailboat', color: '#4cc3ff' },
  museum: { label: 'Visita', icon: 'landmark', color: '#f6c66b' },
  food: { label: 'Restaurante', icon: 'utensils', color: '#ff8a5d' },
  stay: { label: 'Alojamiento', icon: 'house', color: '#c98bff' },
  parking: { label: 'Parking', icon: 'parking', color: '#9fb1d1' },
  other: { label: 'Otro', icon: 'ticket', color: '#ff5d73' },
}

// Une plan + reservas de un día en una línea de tiempo ordenada
export function eventsFor(day) {
  const plans = list('plan').filter(p => p.day === day).map(p => ({ ...p, src: 'plan' }))
  const books = list('booking').filter(b => b.date === day).map(b => ({
    ...b, day: b.date, src: 'booking', icon: BOOK_TYPES[b.type]?.icon || 'ticket',
  }))
  return [...plans, ...books].sort((a, b) => (toMin(a.time) ?? 9999) - (toMin(b.time) ?? 9999))
}

export function allEvents(days) {
  return days.flatMap(d => eventsFor(d))
}

export function nextEvent(days, now = new Date()) {
  const evs = allEvents(days).filter(e => e.time)
  for (const e of evs) {
    const start = romeDate(e.day, e.time)
    const end = e.end ? romeDate(e.day, e.end) : new Date(start.getTime() + 30 * 60000)
    if (end > now) return { ...e, start, endD: end, live: start <= now }
  }
  return null
}
