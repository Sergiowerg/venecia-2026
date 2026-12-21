import { useEffect, useRef, useState } from 'preact/hooks'
import { forwardRef } from 'preact/compat'
import { useList, useStore, NOBODY, upsert, remove, allUsers } from '../lib/store.js'
import { PACK_CATS, PACK_SUGGEST, PACK_ICON } from '../data/packing.js'
import { vibrate } from '../lib/util.js'
import { Ic, icSvg } from './Ic.jsx'
import { toast } from './Sheet.jsx'

export function Packing() {
  const me = useStore(s => s.session?.user) || NOBODY
  useStore(s => s.users)
  const users = allUsers()
  const owners = [...users.map(u => ({ id: u.id, name: u.id === me.id ? `${u.name} (yo)` : u.name, color: u.color })), { id: 'shared', name: 'Compartido', color: '#b8862b' }]
  const [owner, setOwner] = useState(me.id)
  const [filter, setFilter] = useState('all')
  const [name, setName] = useState('')
  const [cat, setCat] = useState('ropa')
  const [burst, setBurst] = useState(0)
  const bagRef = useRef()
  const all = useList('pack')
  const mine = all.filter(i => i.owner === owner).sort((a, b) => (a.done - b.done) || a.cat.localeCompare(b.cat) || a.name.localeCompare(b.name))
  const done = mine.filter(i => i.done).length
  const pct = mine.length ? done / mine.length : 0
  const prev = useRef(pct)
  const ownerInfo = owners.find(o => o.id === owner) || owners[0]

  useEffect(() => {
    if (pct === 1 && prev.current < 1 && mine.length) { setBurst(b => b + 1); vibrate([20, 60, 20, 60, 80]); toast('¡Maleta lista!') }
    prev.current = pct
  }, [pct])

  function add(n = name, c = cat) {
    if (!n.trim()) return
    if (mine.some(i => i.name.toLowerCase() === n.trim().toLowerCase())) return toast('Ya está en la lista')
    upsert('pack', null, { owner, name: n.trim(), cat: c, done: false, by: me.id })
    setName(''); vibrate(8)
  }

  function toggle(item, ev) {
    const nd = !item.done
    upsert('pack', item.id, { done: nd })
    vibrate(nd ? 14 : 6)
    if (nd && ev && bagRef.current) fly(ev.currentTarget, bagRef.current, PACK_ICON[item.cat] || 'backpack')
  }

  const shown = mine.filter(i => filter === 'all' ? true : filter === 'todo' ? !i.done : i.done)
  const groups = Object.keys(PACK_CATS).map(k => [k, shown.filter(i => i.cat === k)]).filter(([, l]) => l.length)
  const sugg = (PACK_SUGGEST[cat] || []).filter(s => !mine.some(i => i.name.toLowerCase() === s.toLowerCase()))

  return (
    <div class="packing">
      <div class="seg big scroll-x">
        {owners.map(o => {
          const l = all.filter(i => i.owner === o.id), d = l.filter(i => i.done).length
          return (
            <button key={o.id} class={o.id === owner ? 'on' : ''} style={{ '--c': o.color }} onClick={() => { setOwner(o.id); vibrate(6) }}>
              <span class="dotc" />{o.name}<small>{l.length ? Math.round((d / l.length) * 100) + '%' : '—'}</small>
            </button>
          )
        })}
      </div>

      <section class="bag-stage">
        <Suitcase ref={bagRef} pct={pct} color={ownerInfo.color} items={mine.filter(i => i.done)} burst={burst} />
        <div class="bag-info">
          <h2>{Math.round(pct * 100)}<small>%</small></h2>
          <p>{mine.length ? `${done} metidos · ${mine.length - done} faltan` : 'Lista vacía: añade cosas abajo'}</p>
        </div>
      </section>

      <div class="chips">
        {[['all', 'Todo'], ['todo', 'Me falta'], ['done', 'Ya metido']].map(([k, l]) => <button key={k} class={'chip' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>{l}</button>)}
      </div>

      <form class="add-row" onSubmit={e => { e.preventDefault(); add() }}>
        <select class="field cat-sel" value={cat} onChange={e => setCat(e.currentTarget.value)} aria-label="Categoría">
          {Object.entries(PACK_CATS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
        <input class="field" placeholder={`Añadir a ${ownerInfo.name.replace(' (yo)', '')}…`} value={name} onInput={e => setName(e.currentTarget.value)} />
        <button class="icon-btn primary" type="submit" aria-label="Añadir"><Ic name="plus" size={22} /></button>
      </form>
      {sugg.length > 0 && (
        <div class="sugg scroll-x">
          {sugg.map(s => <button key={s} class="chip ghost" onClick={() => add(s, cat)}><Ic name="plus" size={13} /> {s}</button>)}
        </div>
      )}

      {groups.map(([k, l]) => (
        <section key={k} class="pack-group">
          <h3 class="sec-t inl"><Ic name={PACK_CATS[k].icon} size={17} /> {PACK_CATS[k].label} <small class="muted">{l.filter(i => i.done).length}/{l.length}</small></h3>
          <ul class="pack-list">
            {l.map(i => (
              <li key={i.id} class={'pack-item' + (i.done ? ' done' : '')}>
                <button class="chk" onClick={e => toggle(i, e)} aria-pressed={i.done} aria-label={i.done ? 'Sacar' : 'Meter'}>
                  <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                </button>
                <span class="pi-name" onClick={e => toggle(i, e)}>{i.name}</span>
                <button class="icon-btn tiny-btn" onClick={() => { remove(i.id); vibrate(6) }} aria-label="Quitar"><Ic name="trash" size={16} /></button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!mine.length && <p class="empty">Toca las sugerencias para empezar rápido</p>}
    </div>
  )
}

// Maleta animada: se llena con los objetos marcados y se cierra al 100 %
const Suitcase = forwardRef(function Suitcase({ pct, color, items, burst }, ref) {
  const full = pct >= 1 && items.length > 0
  const shown = items.slice(-18)
  return (
    <div class={'suitcase' + (full ? ' full' : '')} ref={ref} style={{ '--bag': color }}>
      <svg viewBox="0 0 200 220" class="sc-svg" aria-hidden="true">
        <defs>
          <clipPath id="scClip"><rect x="22" y="52" width="156" height="150" rx="20" /></clipPath>
          <linearGradient id="scFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--bag)" stop-opacity=".9" /><stop offset="1" stop-color="var(--bag)" stop-opacity=".45" /></linearGradient>
        </defs>
        <path d="M74 52V34a10 10 0 0 1 10-10h32a10 10 0 0 1 10 10v18" class="sc-handle" />
        <rect x="22" y="52" width="156" height="150" rx="20" class="sc-body" />
        <g clip-path="url(#scClip)">
          <g class="sc-level" style={{ transform: `translateY(${(1 - pct) * 150}px)` }}>
            <rect x="0" y="56" width="200" height="160" fill="url(#scFill)" />
            <path class="sc-wave" d="M-100 58 q 25 -9 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 v 12 h -400 z" />
          </g>
        </g>
        <rect x="22" y="52" width="156" height="150" rx="20" class="sc-stroke" />
        <path d="M60 52v150M140 52v150" class="sc-strap" />
        <path d="M30 128h140" class="sc-zip" pathLength="1" />
        <circle cx="48" cy="210" r="8" class="sc-wheel" /><circle cx="152" cy="210" r="8" class="sc-wheel" />
      </svg>
      <div class="sc-items">
        {shown.map((it, k) => <span key={it.id} class="sc-it" style={`--k:${k}`}><Ic name={PACK_ICON[it.cat] || 'backpack'} size={18} /></span>)}
      </div>
      <div class="sc-tag">{full ? '¡LISTA!' : `${Math.round(pct * 100)}%`}</div>
      {burst > 0 && <Confetti key={burst} />}
    </div>
  )
})

function Confetti() {
  const cs = ['#a8342a', '#b8862b', '#2f6f73', '#27406b', '#7a4e7a', '#1e2a3e']
  return <div class="confetti">{Array.from({ length: 34 }, (_, i) => <i key={i} style={`--x:${Math.random() * 260 - 130}px;--y:${-Math.random() * 220 - 60}px;--r:${Math.random() * 720 - 360}deg;--d:${Math.random() * 0.3}s;background:${cs[i % cs.length]}`} />)}</div>
}

// Icono que vuela desde la lista hasta la maleta
function fly(fromEl, toEl, icon) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect()
  const el = document.createElement('div')
  el.className = 'flyer'; el.innerHTML = icSvg(icon, 26)
  el.style.left = a.left + a.width / 2 - 14 + 'px'; el.style.top = a.top + a.height / 2 - 14 + 'px'
  document.body.appendChild(el)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height * 0.45 - (a.top + a.height / 2)
  el.animate([
    { transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 90}px) scale(1.5) rotate(160deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) scale(.4) rotate(320deg)`, opacity: 0.2 },
  ], { duration: 650, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => { el.remove(); toEl.classList.remove('bump'); void toEl.offsetWidth; toEl.classList.add('bump') }
}
