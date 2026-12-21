import { useEffect, useState } from 'preact/hooks'
import { useStore, NOBODY } from '../lib/store.js'
import { TRIP, DAY_INFO } from '../data/trip.js'
import { PHRASES } from '../data/phrases.js'
import { countdown, romeNow, tripPhase, human, navigate, dayLabel } from '../lib/util.js'
import { eventsFor, nextEvent } from '../lib/events.js'
import { useWeather } from './Weather.jsx'
import { daySummary, wmo, tideLevel, outfit } from '../lib/weather.js'
import { SyncDot } from './SyncDot.jsx'
import { Ic } from './Ic.jsx'

function useNow(ms = 1000) {
  const [n, setN] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setN(new Date()), ms); return () => clearInterval(t) }, [])
  return n
}

const INDEX = [
  ['album', 'images', 'Álbum privado', 'Vuestras fotos y vídeos, cifrados'],
  ['cartera', 'ticket', 'Reservas', 'Vuelos, hotel, visitas y códigos'],
  ['maletas', 'luggage', 'Maletas', 'Lo que lleva cada uno y lo que falta'],
  ['mapa', 'tree', 'Navidad en el mapa', 'Mercadillos, pistas de hielo, belenes', { cat: 'navidad' }],
  ['islas', 'compass', 'Murano y Burano', 'Ruta, horarios del vaporetto y qué ver'],
  ['traductor', 'languages', 'Italiano', 'Frases rápidas y traductor por voz'],
]

export function Home() {
  const user = useStore(s => s.session?.user) || NOBODY
  useStore(s => s.items)
  const now = useNow()
  const phase = tripPhase(now)
  const { day: today } = romeNow(now)
  const focusDay = TRIP.days.includes(today) ? today : TRIP.days[0]
  const wx = useWeather()
  const sum = daySummary(wx, focusDay)
  const next = nextEvent(TRIP.days, now)
  const cd = countdown(new Date(TRIP.start), now)
  const dayIdx = TRIP.days.indexOf(today)
  const todays = eventsFor(focusDay)
  const allPhr = PHRASES.flatMap(c => c.items)
  const phr = allPhr[(now.getDate() * 7 + now.getHours()) % allPhr.length]
  const wear = outfit(sum)[0]

  return (
    <div class="home">
      <div class="hero-art"><img src="art/hero.webp" alt="" width="1200" height="900" fetchpriority="high" /></div>
      <section class="hero">
        <div class="hero-top">
          <span class="hello">Ciao, <b style={{ color: user.color }}>{user.name}</b></span>
          <SyncDot />
        </div>
        <h1 class="brand">Venezia <em>a due</em></h1>
        <p class="kicker">23 – 26 dicembre 2026 · Jaén → Venezia</p>
        {phase === 'before' && (
          <div class="countdown">
            {[['d', 'días'], ['h', 'horas'], ['m', 'min'], ['s', 'seg']].map(([k, l]) => (
              <div class="cd" key={k}><b>{String(cd[k]).padStart(2, '0')}</b><span>{l}</span></div>
            ))}
          </div>
        )}
        {phase === 'during' && <p class="phase"><Ic name={DAY_INFO[today]?.icon} size={18} /> Día {dayIdx + 1} de 4 · {DAY_INFO[today]?.title}</p>}
        {phase === 'after' && <p class="phase"><Ic name="heart" size={18} /> Grazie, Venezia</p>}
      </section>

      {next && (
        <a class="card next stagger" href="#/plan" style="--i:0">
          <div class="next-badge">{next.live ? 'AHORA' : 'PRÓXIMO'}</div>
          <div class="next-row">
            <span class="next-ic"><Ic name={next.icon} size={22} /></span>
            <div>
              <h3>{next.title}</h3>
              <p class="muted small">{dayLabel(next.day)} · {next.time}{next.end ? '–' + next.end : ''} · {next.live ? 'en curso' : human(Math.round((next.start - now) / 60000))}</p>
            </div>
          </div>
        </a>
      )}

      <a class="card wx-mini stagger" href="#/tiempo" style="--i:1">
        {sum ? (
          <>
            <div class="wx-big"><Ic name={wmo(sum.code)[1]} size={44} sw={1.3} /></div>
            <div class="wx-txt">
              <p class="label">{phase === 'during' ? 'Hoy en Venecia' : dayLabel(focusDay) + ' en Venecia'}</p>
              <h3>{Math.round(sum.min)}° / {Math.round(sum.max)}° · {wmo(sum.code)[0]}</h3>
              <p class="muted small inl"><Ic name="droplets" size={14} /> {sum.hum ?? '–'}% <Ic name="waves" size={14} /> {sum.tideMax != null ? `${sum.tideMax} cm (${tideLevel(sum.tideMax).label})` : 'marea —'}</p>
              {wear && <p class="wear inl"><Ic name={wear[0]} size={14} /> {wear[1]}</p>}
            </div>
          </>
        ) : <p class="muted">{wx === null ? 'Cargando el tiempo…' : 'El pronóstico de esos días aparecerá cuando falten menos de 16 días.'}</p>}
      </a>

      <section class="stagger" style="--i:2">
        <div class="sec-row"><h2 class="sec-h">{phase === 'during' ? 'Hoy' : dayLabel(focusDay)} <span>· {DAY_INFO[focusDay]?.title}</span></h2><a href={'#/plan?d=' + focusDay} class="link">Ver día</a></div>
        <ul class="mini-tl">
          {todays.slice(0, 6).map(e => (
            <li key={e.id}><span class="t">{e.time || '—'}</span><span class="e"><Ic name={e.icon} size={16} /></span><span class="n">{e.title}</span></li>
          ))}
        </ul>
      </section>

      <section class="stagger" style="--i:3">
        <h2 class="sec-h">Índice</h2>
        <nav class="index">
          {INDEX.map(([r, ic, l, d, p]) => (
            <button class="ix" key={l} onClick={() => navigate(r, p)}>
              <span class="ix-ic"><Ic name={ic} size={20} /></span>
              <span class="ix-t"><b>{l}</b><small>{d}</small></span>
              <Ic name="chevron-right" size={18} class="ix-go" />
            </button>
          ))}
        </nav>
      </section>

      <section class="card phrase stagger" style="--i:4" onClick={() => navigate('traductor')}>
        <p class="label">Frase del momento</p>
        <h3 class="it">{phr[1]}</h3>
        <p class="small">{phr[0]} · <i class="muted">{phr[2]}</i></p>
      </section>
    </div>
  )
}
