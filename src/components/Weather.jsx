import { useEffect, useState } from 'preact/hooks'
import { TRIP, DAY_INFO } from '../data/trip.js'
import { cachedWeather, fetchWeather, daySummary, tideSeries, tideLevel, outfit, wmo } from '../lib/weather.js'
import { romeNow, dayLabel } from '../lib/util.js'
import { Ic } from './Ic.jsx'

// Hook compartido: devuelve la caché al instante y refresca si tiene >30 min
let mem = cachedWeather(), inflight = null
const subs = new Set()
export function useWeather() {
  const [d, setD] = useState(mem)
  useEffect(() => {
    subs.add(setD)
    if (!mem || Date.now() - mem.at > 30 * 60000) {
      inflight ||= fetchWeather().then(x => { mem = x; subs.forEach(f => f(x)) }).catch(() => { if (!mem) subs.forEach(f => f(false)) }).finally(() => { inflight = null })
    }
    return () => subs.delete(setD)
  }, [])
  return d
}

export function Weather() {
  const data = useWeather()
  const today = romeNow().day
  const [day, setDay] = useState(TRIP.days.includes(today) ? today : TRIP.days[0])
  const s = daySummary(data, day)
  const cur = data?.wx?.current
  const hours = data?.wx?.hourly ? data.wx.hourly.time.map((t, i) => [t, i]).filter(([t]) => t.startsWith(day) && +t.slice(11, 13) >= 7 && +t.slice(11, 13) % 2 === 1) : []

  return (
    <div class="weather">
      {cur && (
        <section class="card now-wx stagger" style="--i:0">
          <div class="big-ic"><Ic name={wmo(cur.weather_code)[1]} size={56} sw={1.5} /></div>
          <div>
            <p class="muted">Ahora en Venecia</p>
            <h2>{Math.round(cur.temperature_2m)}°<small> sensación {Math.round(cur.apparent_temperature)}°</small></h2>
            <p class="muted inl">{wmo(cur.weather_code)[0]} · <Ic name="droplets" size={14} /> {cur.relative_humidity_2m}% · <Ic name="wind" size={14} /> {Math.round(cur.wind_speed_10m)} km/h</p>
          </div>
        </section>
      )}

      <div class="days">
        {TRIP.days.map(d => {
          const x = daySummary(data, d)
          return (
            <button key={d} class={'day' + (d === day ? ' on' : '')} onClick={() => setDay(d)}>
              <span class="dl">{DAY_INFO[d].label}</span>
              <span class="dw">{x ? <><Ic name={wmo(x.code)[1]} size={14} /> {Math.round(x.min)}/{Math.round(x.max)}°</> : '—'}</span>
            </button>
          )
        })}
      </div>

      {data === null && <div class="loader" />}
      {data === false && <p class="empty">No se pudo cargar el tiempo (¿sin conexión?).</p>}
      {data && !s && <p class="empty">El pronóstico para {dayLabel(day)} aparecerá cuando falten menos de 16 días.</p>}

      {s && (
        <div key={day}>
          <section class="card stagger" style="--i:1">
            <div class="wx-head">
              <span class="big-ic"><Ic name={wmo(s.code)[1]} size={56} sw={1.5} /></span>
              <div>
                <h2>{Math.round(s.min)}° / {Math.round(s.max)}°</h2>
                <p class="muted">{wmo(s.code)[0]} · sensación mínima {Math.round(s.feelMin)}°</p>
              </div>
            </div>
            <div class="stats">
              <div><Ic name="droplets" size={18} /><b>{s.hum ?? '–'}%</b><small>humedad</small></div>
              <div><Ic name="umbrella" size={18} /><b>{s.rainProb ?? 0}%</b><small>{s.rain?.toFixed(1)} mm</small></div>
              <div><Ic name="wind" size={18} /><b>{Math.round(s.wind)}</b><small>km/h</small></div>
              <div><Ic name="sunrise" size={18} /><b>{s.sunrise}</b><small>ocaso {s.sunset}</small></div>
            </div>
            {hours.length > 0 && (
              <div class="hours scroll-x">
                {hours.map(([t, i]) => (
                  <div class="hr" key={t}>
                    <small>{t.slice(11, 16)}</small>
                    <Ic name={wmo(data.wx.hourly.weather_code[i])[1]} size={20} />
                    <b>{Math.round(data.wx.hourly.temperature_2m[i])}°</b>
                    <small class="blue">{data.wx.hourly.precipitation_probability[i] ?? 0}%</small>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section class="card stagger" style="--i:2">
            <h3 class="inl"><Ic name="shirt" size={18} /> Qué ponerse</h3>
            <ul class="outfit">
              {outfit(s).map(([e, t, d], i) => <li key={i} class="stagger" style={`--i:${i + 2}`}><span class="o-e"><Ic name={e} size={22} /></span><div><b>{t}</b><p class="muted small">{d}</p></div></li>)}
            </ul>
            {day === '2026-12-24' && <p class="notes inl"><Ic name="church" size={15} /> Hoy toca Basílica: hombros y rodillas cubiertos y mochila pequeña.</p>}
          </section>

          <Tide data={data} day={day} s={s} />
        </div>
      )}
      <p class="tiny center">Datos: Open-Meteo (tiempo) y Open-Meteo Marine (marea estimada).</p>
    </div>
  )
}

function Tide({ data, day, s }) {
  const pts = tideSeries(data, day)
  const lvl = tideLevel(s.tideMax)
  if (!pts.length) return (
    <section class="card tide-card stagger" style="--i:3">
      <div class="tide-art"><img src="art/acqua.webp" alt="" loading="lazy" width="900" height="600" /></div>
      <h3 class="inl"><Ic name="waves" size={18} /> Marea (acqua alta)</h3>
      <p class="muted">La previsión de marea solo llega a ~8 días vista.</p>
      <a class="btn ghost wide" href="https://www.comune.venezia.it/it/content/previsioni-marea" target="_blank" rel="noopener">Previsión oficial del Comune</a>
    </section>
  )
  const W = 320, H = 130, min = Math.min(-40, ...pts.map(p => p.cm)), max = Math.max(120, ...pts.map(p => p.cm))
  const x = i => (i / (pts.length - 1)) * W, y = v => H - ((v - min) / (max - min)) * H
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.cm).toFixed(1)}`).join('')
  return (
    <section class="card tide-card stagger" style="--i:3">
      <div class="tide-art"><img src="art/acqua.webp" alt="" loading="lazy" width="900" height="600" /></div>
      <div class="card-h"><h3 class="inl"><Ic name="waves" size={18} /> Marea (acqua alta)</h3><span class={'tone ' + lvl.tone}>{lvl.label}</span></div>
      <svg class="tide" viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label={`Marea máxima ${s.tideMax} centímetros`}>
        <defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#27406b" stop-opacity=".22" /><stop offset="1" stop-color="#27406b" stop-opacity="0" /></linearGradient></defs>
        {[80, 110].map(t => t < max && <g key={t}><line x1="0" x2={W} y1={y(t)} y2={y(t)} class={'thr t' + t} /><text x={W - 2} y={y(t) - 3} text-anchor="end" class="thr-l">{t} cm</text></g>)}
        <path d={path + `L${W},${H}L0,${H}Z`} fill="url(#tg)" class="tide-fill" />
        <path d={path} class="tide-line" />
        {s.tides.filter(t => t.type === 'max').map(t => {
          const i = pts.findIndex(p => p.t === t.t)
          return i >= 0 && <g key={t.t}><circle cx={x(i)} cy={y(t.cm)} r="3.5" class="tide-pk" /><text x={x(i)} y={y(t.cm) - 7} text-anchor="middle" class="pk-l">{t.cm}</text></g>
        })}
        {[0, 6, 12, 18].map(h => <text key={h} x={x(Math.min(pts.length - 1, h))} y={H + 14} class="ax">{String(h).padStart(2, '0')}h</text>)}
      </svg>
      <p class="muted small">{lvl.text}</p>
      <div class="tide-peaks">{s.tides.map(t => <span key={t.t} class={'chip ' + (t.type === 'max' ? 'hi' : '')}><Ic name={t.type === 'max' ? 'arrow-up' : 'arrow-down'} size={13} /> {t.time} · {t.cm} cm</span>)}</div>
      <p class="tiny">Estimación astronómica aproximada sobre el cero de Punta della Salute. Para avisos reales mirad el Centro Maree del Comune (también suenan sirenas en la ciudad cuando se espera acqua alta).</p>
      <a class="btn ghost wide" href="https://www.comune.venezia.it/it/content/previsioni-marea" target="_blank" rel="noopener">Previsión oficial del Comune</a>
    </section>
  )
}
