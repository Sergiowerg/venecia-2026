import { useEffect, useState } from 'preact/hooks'
import { useStore, NOBODY } from '../lib/store.js'
import { TRIP, DAY_INFO } from '../data/trip.js'
import { PHRASES } from '../data/phrases.js'
import { countdown, romeNow, tripPhase, human, navigate, dayLabel } from '../lib/util.js'
import { eventsFor, nextEvent } from '../lib/events.js'
import { useWeather } from './Weather.jsx'
import { daySummary, wmo, tideLevel, outfit } from '../lib/weather.js'
import { Gondola, Snow } from './Snow.jsx'
import { SyncDot } from './SyncDot.jsx'
import { Ic } from './Ic.jsx'

function useNow(ms = 1000) {
  const [n, setN] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setN(new Date()), ms); return () => clearInterval(t) }, [])
  return n
}

const QUICK = [
  ['maletas', 'luggage', 'Maletas', '#ff5d73'], ['traductor', 'languages', 'Traductor', '#7aa2ff'], ['islas', 'compass', 'Islas', '#f6c66b'],
  ['mapa', 'tree', 'Navidad', '#3fd3b5', { cat: 'navidad' }], ['cartera', 'ticket', 'Reservas', '#c98bff'], ['tiempo', 'waves', 'Mareas', '#4cc3ff'],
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
      <Snow count={30} />
      <section class="hero">
        <div class="hero-top">
          <span class="hello">Ciao, <b style={{ color: user.color }}>{user.name}</b></span>
          <SyncDot />
        </div>
        <h1 class="brand">Venezia <em>a due</em></h1>
        {phase === 'before' && (
          <div class="countdown">
            {[['d', 'días'], ['h', 'horas'], ['m', 'min'], ['s', 'seg']].map(([k, l]) => (
              <div class="cd" key={k}><b key={cd[k]} class="tick">{String(cd[k]).padStart(2, '0')}</b><span>{l}</span></div>
            ))}
          </div>
        )}
        {phase === 'during' && <p class="phase"><Ic name={DAY_INFO[today]?.icon} size={16} /> Día {dayIdx + 1} de 4 · {DAY_INFO[today]?.title}</p>}
        {phase === 'after' && <p class="phase"><Ic name="heart" size={16} /> ¡Qué viaje! Grazie, Venezia</p>}
        <Gondola class="hero-gondola" />
      </section>

      {next && (
        <a class="card next stagger" href="#/plan" style="--i:0">
          <div class="next-badge">{next.live ? 'AHORA' : 'PRÓXIMO'}</div>
          <div class="next-row">
            <span class="next-ic"><Ic name={next.icon} size={26} /></span>
            <div>
              <h3>{next.title}</h3>
              <p class="muted">{dayLabel(next.day)} · {next.time}{next.end ? '–' + next.end : ''} · {next.live ? 'en curso' : human(Math.round((next.start - now) / 60000))}</p>
            </div>
          </div>
        </a>
      )}

      <a class="card wx-mini stagger" href="#/tiempo" style="--i:1">
        {sum ? (
          <>
            <div class="wx-big"><Ic name={wmo(sum.code)[1]} size={52} sw={1.5} /></div>
            <div class="wx-txt">
              <p class="muted">{phase === 'during' ? 'Hoy en Venecia' : dayLabel(focusDay) + ' en Venecia'}</p>
              <h3>{Math.round(sum.min)}° / {Math.round(sum.max)}° · {wmo(sum.code)[0]}</h3>
              <p class="muted inl"><Ic name="droplets" size={14} /> {sum.hum ?? '–'}% <Ic name="waves" size={14} /> {sum.tideMax != null ? `${sum.tideMax} cm (${tideLevel(sum.tideMax).label})` : 'marea —'}</p>
              {wear && <p class="wear inl"><Ic name={wear[0]} size={14} /> {wear[1]}</p>}
            </div>
          </>
        ) : <p class="muted">{wx === null ? 'Cargando el tiempo…' : 'El pronóstico de esos días aparecerá cuando falten menos de 16 días.'}</p>}
      </a>

      <div class="quick">
        {QUICK.map(([r, ic, l, c, p], i) => (
          <button class="q stagger" style={`--i:${i + 2};--c:${c}`} key={r + l} onClick={() => navigate(r, p)}>
            <span class="q-e"><Ic name={ic} size={24} /></span><span>{l}</span>
          </button>
        ))}
      </div>

      <section class="card stagger" style="--i:8">
        <div class="card-h"><h3>{phase === 'during' ? 'Hoy' : dayLabel(focusDay)} · {DAY_INFO[focusDay]?.title}</h3><a href={'#/plan?d=' + focusDay} class="link">Ver todo</a></div>
        <ul class="mini-tl">
          {todays.slice(0, 6).map(e => (
            <li key={e.id}><span class="t">{e.time || '—'}</span><span class="e"><Ic name={e.icon} size={16} /></span><span class="n">{e.title}</span></li>
          ))}
        </ul>
      </section>

      <section class="card phrase stagger" style="--i:9" onClick={() => navigate('traductor')}>
        <p class="muted inl"><Ic name="chat" size={14} /> Frase del momento</p>
        <h3 class="it">{phr[1]}</h3>
        <p>{phr[0]} · <i class="muted">{phr[2]}</i></p>
      </section>
    </div>
  )
}
