import { list } from './store.js'
import { romeDate, toMin } from './util.js'

export const BOOK_TYPES = {
  flight: { label: 'Vuelo', icon: 'plane', color: '#27406b' },
  bus: { label: 'Bus', icon: 'bus', color: '#2f6f73' },
  boat: { label: 'Barco / góndola', icon: 'sailboat', color: '#3c7a99' },
  museum: { label: 'Visita', icon: 'landmark', color: '#b8862b' },
  food: { label: 'Restaurante', icon: 'utensils', color: '#b5552f' },
  stay: { label: 'Alojamiento', icon: 'house', color: '#7a4e7a' },
  parking: { label: 'Parking', icon: 'parking', color: '#7a7265' },
  other: { label: 'Otro', icon: 'ticket', color: '#a8342a' },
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
