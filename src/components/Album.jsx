import { useEffect, useRef, useState } from 'preact/hooks'
import { createPortal } from 'preact/compat'
import { useStore, REMOTE } from '../lib/store.js'
import { unlock, lock, vaultState, onVault, watchAlbum, thumbUrl, fetchBlob, upload, remove, vaultError, whoName, QUOTA, MAX_VIDEO_IN } from '../lib/vault.js'
import { saveFile as saveRaw, shareFile as shareRaw, NATIVE } from '../lib/native.js'
import { toStandard } from '../lib/compress.js'

// Al guardar o compartir se "descomprime" a un formato normal (JPEG / MP4)
const saveFile = async (b, n) => saveRaw(await toStandard(b), n)
const shareFile = async (b, n) => shareRaw(await toStandard(b), n)
import { vibrate } from '../lib/util.js'
import { toast } from './Sheet.jsx'
import { Ic } from './Ic.jsx'

const mb = n => (n / 1048576).toFixed(n > 104857600 ? 0 : 1) + ' MB'
const fmtDate = t => new Date(t).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const dayKey = t => new Date(t).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const fileName = it => {
  const d = new Date(it.meta.taken || it.at), p = x => String(x).padStart(2, '0')
  const ext = it.meta.kind === 'video' ? (it.meta.mime.split('/')[1] || 'mp4').replace('quicktime', 'mov') : 'jpg'
  return `Venezia_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}_${it.id.slice(0, 5)}.${ext}`
}

export function Album() {
  const [st, setSt] = useState(vaultState())
  useEffect(() => onVault(setSt), [])
  if (!REMOTE) return <div class="card"><p>El álbum necesita la base de datos (Firebase) configurada.</p></div>
  if (st === 'locked') return <Unlock />
  if (st === 'waiting') return <Waiting />
  return <Gallery />
}

function Unlock() {
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [errTxt, setErr] = useState('')
  const [shake, setShake] = useState(false)
  async function go() {
    setBusy(true); setErr('')
    try { await unlock(pin) } catch (e) { setErr(vaultError(e)); setShake(true); vibrate([30, 40, 30]); setTimeout(() => setShake(false), 500); setPin('') }
    setBusy(false)
  }
  const press = k => {
    if (busy) return
    vibrate(8)
    if (k === 'del') return setPin(pin.slice(0, -1))
    if (k === 'ok') return pin.length >= 4 && go()
    setPin((pin + k).slice(0, 8)); setErr('')
  }
  return (
    <div class="album-lock">
      <div class="art round"><img src="art/natale.webp" alt="" width="900" height="600" /></div>
      <div class={'login-card' + (shake ? ' shake' : '')}>
        <p class="hint inl" style="justify-content:center"><Ic name="lock" size={18} /> Álbum privado</p>
        <p class="small muted center">Escribe tu PIN. Las fotos se cifran en el móvil: ni Google ni nadie más puede verlas.</p>
        <div class="pin-dots">{Array.from({ length: Math.max(4, pin.length) }, (_, i) => <span key={i} class={'dot' + (i < pin.length ? ' on' : '')} />)}</div>
        <p class="err" role="alert">{busy ? 'Abriendo…' : errTxt}</p>
        <div class="pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map(k => (
            <button key={k} class={'key' + (k === 'ok' ? ' ok' : '') + (k === 'del' ? ' del' : '')} onClick={() => press(k)} disabled={k === 'ok' && (pin.length < 4 || busy)}>
              {k === 'del' ? <Ic name="delete" size={24} /> : k === 'ok' ? <Ic name="unlock" size={22} /> : k}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Waiting() {
  const users = useStore(s => s.users)
  const me = useStore(s => s.session?.user?.id)
  const other = users.find(u => u.id !== me)
  return (
    <div class="card center">
      <div class="loader" />
      <h3>Esperando la llave del álbum</h3>
      <p class="muted">{other ? `${other.name} ya creó el álbum.` : 'El álbum ya existe.'} En cuanto {other ? other.name : 'la otra persona'} abra el álbum en su móvil, la llave se compartirá contigo automáticamente (cifrada solo para ti).</p>
      <button class="btn ghost wide" onClick={lock}>Cerrar</button>
    </div>
  )
}

function Gallery() {
  const users = useStore(s => s.users)
  const [items, setItems] = useState(null)
  const [queue, setQueue] = useState([])
  const [view, setView] = useState(-1)
  const [saving, setSaving] = useState(null)
  const input = useRef()

  useEffect(() => watchAlbum((l, e) => { if (l) setItems(l); else toast(vaultError(e)) }), [])

  const used = (items || []).reduce((a, b) => a + (b.size || 0), 0)
  const color = uid => users.find(u => u.id === uid)?.color || 'var(--mut)'

  async function addFiles(files) {
    const list = [...files]
    input.current.value = ''
    for (const f of list) {
      if (f.type.startsWith('video/') && f.size > MAX_VIDEO_IN) { toast('Vídeo demasiado grande: recórtalo antes'); continue }
      if (used + Math.min(f.size, 50e6) > QUOTA) { toast('El álbum está lleno (≈900 MB)'); break }
      const qid = Math.random().toString(36).slice(2)
      setQueue(q => [...q, { qid, name: f.name, p: 0, ph: 'En cola' }])
      try { await upload(f, (p, ph) => setQueue(q => q.map(x => x.qid === qid ? { ...x, p, ph: ph || x.ph } : x))) }
      catch (e) { toast(vaultError(e)) }
      setQueue(q => q.filter(x => x.qid !== qid))
    }
  }

  async function saveAll() {
    if (!items?.length) return
    setSaving(0)
    let where = ''
    try {
      for (let i = 0; i < items.length; i++) { where = await saveFile(await fetchBlob(items[i]), fileName(items[i])); setSaving(i + 1) }
      toast(`Guardado en ${where}`)
    } catch (e) { toast(vaultError(e)) }
    setSaving(null)
  }

  // agrupado por día
  const groups = []
  for (const [i, it] of (items || []).entries()) {
    const k = dayKey(it.meta.taken || it.at)
    if (!groups.length || groups[groups.length - 1].k !== k) groups.push({ k, list: [] })
    groups[groups.length - 1].list.push([i, it])
  }

  return (
    <div class="album">
      <div class="album-head">
        <div>
          <p class="label inl"><Ic name="shield-check" size={14} /> Cifrado de extremo a extremo</p>
          <h2>{items ? `${items.length} ${items.length === 1 ? 'recuerdo' : 'recuerdos'}` : 'Cargando…'}</h2>
          <div class="quota"><div style={{ width: Math.min(100, used / QUOTA * 100) + '%' }} /></div>
          <small class="muted">{mb(used)} de {mb(QUOTA)}</small>
        </div>
        <button class="icon-btn" onClick={lock} aria-label="Bloquear álbum"><Ic name="lock" size={22} /></button>
      </div>

      <div class="album-actions">
        <label class="btn primary file-btn"><Ic name="image-plus" size={18} /> Añadir fotos o vídeos
          <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={e => addFiles(e.currentTarget.files)} />
        </label>
        <button class="btn" onClick={saveAll} disabled={!items?.length || saving !== null}>
          <Ic name="download" size={18} /> {saving !== null ? `${saving}/${items.length}` : 'Guardar todo'}
        </button>
      </div>

      {queue.map(q => (
        <div class="up-row" key={q.qid}><Ic name="upload" size={16} /><span>{q.name}</span><small class="muted">{q.ph} {Math.round(q.p * 100)}%</small><div class="up-bar"><div style={{ width: q.p * 100 + '%' }} /></div></div>
      ))}

      {items && !items.length && <p class="empty">Aún no hay fotos. ¡La primera, en el Rialto!</p>}

      {groups.map(g => (
        <section key={g.k}>
          <h3 class="sec-h small-sec">{g.k}</h3>
          <div class="grid">
            {g.list.map(([i, it]) => <Thumb key={it.id} it={it} color={color(it.by)} onClick={() => setView(i)} />)}
          </div>
        </section>
      ))}

      <p class="tiny center">Todo se comprime en el móvil antes de subir (fotos 2048 px sin ubicación, vídeos a 720p) y al guardar vuelve a JPEG o MP4 normal. {NATIVE ? 'Al guardar van a Documentos › Venezia a due.' : ''}</p>
      {view >= 0 && items?.[view] && createPortal(<Viewer items={items} i={view} setI={setView} />, document.body)}
    </div>
  )
}

function Thumb({ it, color, onClick }) {
  const [src, setSrc] = useState('')
  useEffect(() => { thumbUrl(it).then(setSrc).catch(() => {}) }, [it.id])
  return (
    <button class="thumb" onClick={onClick} style={{ '--c': color }}>
      {src ? <img src={src} alt="" /> : <span class="thumb-ph" />}
      {it.meta.kind === 'video' && <span class="vbadge"><Ic name="play" size={12} /> {it.meta.dur ? Math.round(it.meta.dur) + 's' : ''}</span>}
      <span class="who-dot" />
    </button>
  )
}

function Viewer({ items, i, setI }) {
  const it = items[i]
  const [url, setUrl] = useState('')
  const [p, setP] = useState(0)
  const [errTxt, setErr] = useState('')
  const blob = useRef(null)
  const x0 = useRef(null)

  useEffect(() => {
    let alive = true, u = ''
    setUrl(''); setP(0); setErr(''); blob.current = null
    fetchBlob(it, v => alive && setP(v)).then(b => { if (!alive) return; blob.current = b; u = URL.createObjectURL(b); setUrl(u) }).catch(e => alive && setErr(vaultError(e)))
    return () => { alive = false; if (u) URL.revokeObjectURL(u) }
  }, [it.id])
  useEffect(() => { document.body.classList.add('noscroll'); return () => document.body.classList.remove('noscroll') }, [])

  const go = d => { const n = i + d; if (n >= 0 && n < items.length) setI(n) }
  async function save() { try { toast('Guardado en ' + await saveFile(blob.current, fileName(it))) } catch (e) { toast(vaultError(e)) } }
  async function share() { try { await shareFile(blob.current, fileName(it)) } catch (e) { if (e?.message !== 'Share canceled') toast(vaultError(e)) } }
  async function del() {
    if (!confirm('¿Borrar este recuerdo para los dos? No se puede deshacer.')) return
    try { await remove(it); toast('Borrado'); setI(items.length > 1 ? Math.max(0, i - (i === items.length - 1 ? 1 : 0)) : -1) } catch (e) { toast(vaultError(e)) }
  }

  return (
    <div class="viewer" onTouchStart={e => { x0.current = e.touches[0].clientX }} onTouchEnd={e => { if (x0.current == null) return; const dx = e.changedTouches[0].clientX - x0.current; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); x0.current = null }}>
      <div class="viewer-top">
        <button class="icon-btn" onClick={() => setI(-1)} aria-label="Cerrar"><Ic name="x" size={24} /></button>
        <div class="viewer-info"><b>{whoName(it.by)}</b><small>{fmtDate(it.meta.taken || it.at)} · {mb(it.size)}{it.meta.orig > it.size * 1.2 ? ` (era ${mb(it.meta.orig)})` : ''}</small></div>
        <span class="muted small">{i + 1}/{items.length}</span>
      </div>
      <div class="viewer-media">
        {errTxt ? <p class="err">{errTxt}</p>
          : !url ? <div class="center"><div class="loader" /><small class="muted">Descifrando… {Math.round(p * 100)}%</small></div>
          : it.meta.kind === 'video' ? <video src={url} controls playsInline autoplay />
          : <img src={url} alt="" />}
        {i > 0 && <button class="nav prev" onClick={() => go(-1)} aria-label="Anterior"><Ic name="back" size={28} /></button>}
        {i < items.length - 1 && <button class="nav next" onClick={() => go(1)} aria-label="Siguiente"><Ic name="chevron-right" size={28} /></button>}
      </div>
      <div class="viewer-bar">
        <button class="btn" disabled={!url} onClick={save}><Ic name="download" size={18} /> Guardar</button>
        <button class="btn" disabled={!url} onClick={share}><Ic name="share" size={18} /> Compartir</button>
        <button class="btn danger" onClick={del}><Ic name="trash" size={18} /></button>
      </div>
    </div>
  )
}
