import { useState } from 'preact/hooks'
import { ISLANDS } from '../data/islands.js'
import { useList, upsert } from '../lib/store.js'
import { navigate, vibrate } from '../lib/util.js'
import { IcPin, IcCheck } from './Icons.jsx'

export function Islands({ params }) {
  const [id, setId] = useState(params.i || 'murano')
  const seen = Object.fromEntries(useList('seen').map(s => [s.id, s.v]))
  const isl = ISLANDS.find(x => x.id === id)
  const done = isl.must.filter((m, i) => seen[`seen-${isl.id}-${i}`]).length

  return (
    <div class="islands">
      <div class="seg big">
        {ISLANDS.map(x => <button key={x.id} class={x.id === id ? 'on' : ''} onClick={() => { setId(x.id); vibrate(6) }}>{x.emoji} {x.name}</button>)}
      </div>

      <section class="isl-hero stagger" key={id} style={{ background: isl.grad }}>
        <span class="isl-emoji">{isl.emoji}</span>
        <h2>{isl.name}</h2>
        <p class="isl-time">🕘 {isl.time}</p>
        <div class="isl-prog"><div style={{ width: `${(done / isl.must.length) * 100}%` }} /></div>
        <small>{done}/{isl.must.length} vistos</small>
      </section>

      <p class="lead stagger" style="--i:1">{isl.intro}</p>
      <section class="card route stagger" style="--i:2"><h3>🧭 Ruta propuesta</h3><p>{isl.route}</p></section>

      <h3 class="sec-t">Lo imprescindible</h3>
      <ol class="must">
        {isl.must.map((m, i) => {
          const sid = `seen-${isl.id}-${i}`
          return (
            <li key={sid} class={'card stagger' + (seen[sid] ? ' seen' : '')} style={`--i:${i + 3}`}>
              <span class="num">{i + 1}</span>
              <div>
                <h4>{m.name}</h4>
                <p>{m.text}</p>
                <div class="ev-actions">
                  <button class="chip" onClick={() => navigate('mapa', { f: m.poi })}><IcPin size={14} /> Ver en el mapa</button>
                  <button class={'chip' + (seen[sid] ? ' on' : '')} onClick={() => { upsert('seen', sid, { v: !seen[sid] }); vibrate(10) }}><IcCheck size={14} /> {seen[sid] ? 'Visto' : '¿Visto?'}</button>
                </div>
              </div>
            </li>
          )
        })}
      </ol>

      <section class="card tips stagger" style="--i:9">
        <h3>💡 Consejos</h3>
        <ul>{isl.tips.map(t => <li key={t}>{t}</li>)}</ul>
      </section>
      <p class="tiny center">Horarios de museos e iglesias según sus webs oficiales (MUVE y otras); pueden cambiar en festivos.</p>
    </div>
  )
}
