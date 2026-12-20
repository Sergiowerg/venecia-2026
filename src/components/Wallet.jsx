import { useEffect, useState } from 'preact/hooks'
import { useList, upsert, remove } from '../lib/store.js'
import { TRIP, DAY_INFO } from '../data/trip.js'
import { poiById } from '../data/pois.js'
import { BOOK_TYPES } from '../lib/events.js'
import { romeDate, dayLabel, navigate, vibrate } from '../lib/util.js'
import { Sheet, Field, toast } from './Sheet.jsx'
import { Ic } from './Ic.jsx'

export function Wallet({ params }) {
  const all = useList('booking')
  const [filter, setFilter] = useState('todas')
  const [open, setOpen] = useState(params.open || null)
  const [edit, setEdit] = useState(null)
  useEffect(() => { if (params.open) { setOpen(params.open); setTimeout(() => document.getElementById(params.open)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350) } }, [params.open])

  const now = new Date()
  const endOf = b => b.date ? romeDate(b.date, b.end || b.time || '23:59') : null
  const sorted = [...all].sort((a, b) => ((a.date || '9') + (a.time || '99')).localeCompare((b.date || '9') + (b.time || '99')))
  const shown = sorted.filter(b => filter === 'todas' ? true : filter === 'pend' ? b.status === 'pending' : filter === 'prox' ? !endOf(b) || endOf(b) >= now : endOf(b) && endOf(b) < now)
  const pend = all.filter(b => b.status === 'pending').length

  return (
    <div class="wallet">
      <header class="pagehead">
        <h1>Cartera</h1>
        <p class="muted">{all.length} reservas · {pend ? `${pend} por completar` : 'todo listo'}</p>
      </header>
      <div class="chips scroll-x">
        {[['todas', 'Todas'], ['prox', 'Próximas'], ['pend', 'Pendientes'], ['pas', 'Pasadas']].map(([k, l]) => (
          <button key={k} class={'chip' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>

      <div class="tickets">
        {shown.map((b, i) => {
          const t = BOOK_TYPES[b.type] || BOOK_TYPES.other
          const isOpen = open === b.id
          const poi = b.poi && poiById[b.poi]
          const past = endOf(b) && endOf(b) < now
          return (
            <article id={b.id} key={b.id} class={'ticket stagger' + (isOpen ? ' open' : '') + (past ? ' past' : '')} style={`--i:${i};--c:${t.color}`}>
              <button class="t-main" onClick={() => { setOpen(isOpen ? null : b.id); vibrate(6) }} aria-expanded={isOpen}>
                <div class="t-ic"><Ic name={t.icon} size={24} /></div>
                <div class="t-info">
                  <span class="t-type">{t.label}{b.status === 'pending' && <em class="pend"> · pendiente</em>}</span>
                  <h3>{b.title}</h3>
                  <p class="muted small">{b.date ? dayLabel(b.date) : 'Sin fecha'}{b.time ? ' · ' + b.time : ''}{b.end ? '–' + b.end : ''}</p>
                </div>
                <div class="t-stub">{b.date ? <><b>{+b.date.slice(8)}</b><span>DIC</span></> : '—'}</div>
              </button>
              {isOpen && (
                <div class="t-more">
                  <div class="perf" />
                  {b.code
                    ? <button class="code" onClick={() => { navigator.clipboard?.writeText(b.code); toast('Código copiado'); vibrate(10) }}><span>{b.code}</span><Ic name="copy" size={18} /></button>
                    : <p class="muted small">Sin código guardado. Añádelo en Editar o importa los datos privados en Ajustes.</p>}
                  {b.place && <p class="inl"><Ic name="map-pin" size={15} /> {b.place}</p>}
                  {b.people && <p class="inl"><Ic name="users" size={15} /> {b.people} personas{b.price ? ' · ' + b.price : ''}</p>}
                  {!b.people && b.price && <p class="inl"><Ic name="euro" size={15} /> {b.price}</p>}
                  {b.notes && <p class="notes">{b.notes}</p>}
                  {b.private && <p class="notes priv inl"><Ic name="lock" size={14} /> {b.private}</p>}
                  <div class="ev-actions">
                    {poi && <button class="chip" onClick={() => navigate('mapa', { f: poi.id })}><Ic name="map-pin" size={14} /> Mapa</button>}
                    {b.poi === 'home' && <button class="chip" onClick={() => navigate('mapa', { f: 'home' })}><Ic name="house" size={14} /> Casa</button>}
                    {b.link && <a class="chip" href={b.link} target="_blank" rel="noopener"><Ic name="link" size={14} /> Abrir</a>}
                    <button class="chip" onClick={() => setEdit(b)}><Ic name="pencil" size={14} /> Editar</button>
                    {b.status === 'pending' && <button class="chip" onClick={() => { upsert('booking', b.id, { status: 'confirmed' }); toast('¡Confirmada!') }}><Ic name="check" size={14} /> Confirmar</button>}
                  </div>
                </div>
              )}
            </article>
          )
        })}
        {!shown.length && <p class="empty">Nada por aquí.</p>}
      </div>

      <button class="fab" onClick={() => setEdit({ type: 'museum', title: '', date: TRIP.days[0], time: '', status: 'confirmed' })} aria-label="Añadir reserva"><Ic name="plus" size={26} /></button>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Editar reserva' : 'Nueva reserva'}>
        {close => edit && <BookingForm item={edit} close={close} />}
      </Sheet>
    </div>
  )
}

function BookingForm({ item, close }) {
  const [f, setF] = useState({ ...item })
  const set = k => e => setF({ ...f, [k]: e.currentTarget.value })
  return (
    <form class="form" onSubmit={e => { e.preventDefault(); if (!f.title.trim()) return; upsert('booking', f.id, f); toast('Reserva guardada'); close() }}>
      <Field label="Tipo">
        <div class="emoji-pick">{Object.entries(BOOK_TYPES).map(([k, t]) => <button type="button" key={k} class={f.type === k ? 'on' : ''} onClick={() => setF({ ...f, type: k })} title={t.label} aria-label={t.label}><Ic name={t.icon} size={20} /></button>)}</div>
      </Field>
      <Field label="Nombre"><input class="field" value={f.title} onInput={set('title')} required /></Field>
      <div class="row2">
        <Field label="Día">
          <select class="field" value={f.date || ''} onChange={set('date')}>
            <option value="">—</option>{TRIP.days.map(d => <option key={d} value={d}>{DAY_INFO[d].label}</option>)}
          </select>
        </Field>
        <Field label="Hora"><input class="field" type="time" value={f.time || ''} onInput={set('time')} /></Field>
        <Field label="Fin"><input class="field" type="time" value={f.end || ''} onInput={set('end')} /></Field>
      </div>
      <Field label="Código / localizador (solo en vuestra base de datos)"><input class="field mono" value={f.code || ''} onInput={set('code')} autoComplete="off" /></Field>
      <Field label="Lugar / dirección"><input class="field" value={f.place || ''} onInput={set('place')} /></Field>
      <div class="row2">
        <Field label="Personas"><input class="field" type="number" min="1" value={f.people || ''} onInput={set('people')} /></Field>
        <Field label="Precio"><input class="field" value={f.price || ''} onInput={set('price')} /></Field>
      </div>
      <Field label="Enlace (PDF, web, app…)"><input class="field" type="url" value={f.link || ''} onInput={set('link')} /></Field>
      <Field label="Notas"><textarea class="field" rows={3} value={f.notes || ''} onInput={set('notes')} /></Field>
      <Field label="Datos privados (nº de billetes, puerta…)"><textarea class="field mono" rows={2} value={f.private || ''} onInput={set('private')} /></Field>
      <Field label="Estado">
        <div class="seg">{[['confirmed', 'Confirmada'], ['pending', 'Pendiente']].map(([k, l]) => <button type="button" key={k} class={f.status === k ? 'on' : ''} onClick={() => setF({ ...f, status: k })}>{l}</button>)}</div>
      </Field>
      <div class="form-actions">
        {f.id && <button type="button" class="btn danger" onClick={() => { if (confirm('¿Borrar esta reserva?')) { remove(f.id); toast('Borrada'); close() } }}>Borrar</button>}
        <button class="btn primary" type="submit">Guardar</button>
      </div>
    </form>
  )
}
