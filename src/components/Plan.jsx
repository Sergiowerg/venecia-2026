import { useEffect, useState } from 'preact/hooks'
import { useStore, upsert, remove } from '../lib/store.js'
import { TRIP, DAY_INFO } from '../data/trip.js'
import { poiById } from '../data/pois.js'
import { eventsFor, BOOK_TYPES } from '../lib/events.js'
import { romeNow, toMin, navigate, vibrate } from '../lib/util.js'
import { useWeather } from './Weather.jsx'
import { daySummary, wmo } from '../lib/weather.js'
import { Sheet, Field, toast } from './Sheet.jsx'
import { Ic, ICON_CHOICES } from './Ic.jsx'

export function Plan({ params }) {
  useStore(s => s.items)
  const now = romeNow()
  const [day, setDay] = useState(params.d || (TRIP.days.includes(now.day) ? now.day : TRIP.days[0]))
  const [edit, setEdit] = useState(null)
  const wx = useWeather()
  const evs = eventsFor(day)
  const nowMin = now.day === day ? toMin(now.time) : null

  useEffect(() => { params.d && setDay(params.d) }, [params.d])

  return (
    <div class="plan">
      <header class="pagehead">
        <h1>Plan</h1>
        <p class="muted inl"><Ic name={DAY_INFO[day].icon} size={15} /> {DAY_INFO[day].title}</p>
      </header>

      <div class="days" role="tablist">
        {TRIP.days.map(d => {
          const s = daySummary(wx, d)
          return (
            <button key={d} role="tab" aria-selected={d === day} class={'day' + (d === day ? ' on' : '')} onClick={() => { setDay(d); vibrate(6) }}>
              <span class="dl">{DAY_INFO[d].label}</span>
              <span class="dw">{s ? <><Ic name={wmo(s.code)[1]} size={14} /> {Math.round(s.max)}°</> : <Ic name={DAY_INFO[d].icon} size={14} />}</span>
            </button>
          )
        })}
      </div>

      <ol class="timeline" key={day}>
        {evs.map((e, i) => {
          const st = toMin(e.time), en = toMin(e.end) ?? (st != null ? st + 30 : null)
          const past = nowMin != null && en != null && en < nowMin
          const live = nowMin != null && st != null && st <= nowMin && nowMin <= en
          const poi = e.poi && (e.poi === 'home' ? null : poiById[e.poi])
          return (
            <li key={e.id} class={'ev stagger' + (e.src === 'booking' ? ' is-book' : '') + (past || e.done ? ' past' : '') + (live ? ' live' : '')} style={`--i:${i}`}>
              <div class="ev-time">{e.time || '··:··'}{e.end && <small>{e.end}</small>}</div>
              <div class="ev-dot"><Ic name={e.icon} size={16} /></div>
              <div class="ev-body" onClick={() => e.src === 'booking' ? navigate('cartera', { open: e.id }) : setEdit(e)}>
                <h3>{e.title}</h3>
                {e.src === 'booking' && <span class="pill" style={{ '--c': BOOK_TYPES[e.type]?.color }}><Ic name="ticket" size={13} /> Reserva{e.status === 'pending' ? ' · pendiente' : ''}</span>}
                {e.place && e.src === 'booking' && <p class="muted small">{e.place}</p>}
                {e.notes && <p class="notes">{e.notes}</p>}
                <div class="ev-actions">
                  {poi && <button class="chip" onClick={ev => { ev.stopPropagation(); navigate('mapa', { f: poi.id }) }}><Ic name="map-pin" size={14} /> {poi.name.split('·')[0].trim()}</button>}
                  {e.poi === 'home' && <button class="chip" onClick={ev => { ev.stopPropagation(); navigate('mapa', { f: 'home' }) }}><Ic name="house" size={14} /> Casa</button>}
                  {e.src === 'plan' && (
                    <button class={'chip' + (e.done ? ' on' : '')} onClick={ev => { ev.stopPropagation(); upsert('plan', e.id, { done: !e.done }); vibrate(10) }}>
                      <Ic name="check" size={14} /> {e.done ? 'Hecho' : '¿Hecho?'}
                    </button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
        {!evs.length && <li class="empty">Nada planeado aún. ¡Añade algo!</li>}
      </ol>

      <button class="fab" onClick={() => setEdit({ day, time: '', title: '', icon: 'map-pin' })} aria-label="Añadir al plan"><Ic name="plus" size={26} /></button>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Editar plan' : 'Añadir al plan'}>
        {close => edit && <PlanForm item={edit} close={close} />}
      </Sheet>
    </div>
  )
}


function PlanForm({ item, close }) {
  const [f, setF] = useState({ ...item })
  const set = k => e => setF({ ...f, [k]: e.currentTarget.value })
  return (
    <form class="form" onSubmit={e => { e.preventDefault(); if (!f.title.trim()) return; upsert('plan', f.id, f); toast('Guardado'); close() }}>
      <Field label="Qué"><input class="field" value={f.title} onInput={set('title')} placeholder="Ej. Spritz en Campo Santa Margherita" required /></Field>
      <div class="row2">
        <Field label="Día">
          <select class="field" value={f.day} onChange={set('day')}>{TRIP.days.map(d => <option value={d} key={d}>{DAY_INFO[d].label}</option>)}</select>
        </Field>
        <Field label="Desde"><input class="field" type="time" value={f.time} onInput={set('time')} /></Field>
        <Field label="Hasta"><input class="field" type="time" value={f.end || ''} onInput={set('end')} /></Field>
      </div>
      <Field label="Icono">
        <div class="emoji-pick">{ICON_CHOICES.map(e => <button type="button" key={e} class={f.icon === e ? 'on' : ''} onClick={() => setF({ ...f, icon: e })} aria-label={e}><Ic name={e} size={20} /></button>)}</div>
      </Field>
      <Field label="Lugar (del mapa)">
        <select class="field" value={f.poi || ''} onChange={set('poi')}>
          <option value="">— ninguno —</option>
          <option value="home">Casa (apartamento)</option>
          {Object.values(poiById).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="Notas"><textarea class="field" rows={3} value={f.notes || ''} onInput={set('notes')} /></Field>
      <div class="form-actions">
        {f.id && <button type="button" class="btn danger" onClick={() => { if (confirm('¿Borrar este plan?')) { remove(f.id); toast('Borrado'); close() } }}>Borrar</button>}
        <button class="btn primary" type="submit">Guardar</button>
      </div>
    </form>
  )
}
