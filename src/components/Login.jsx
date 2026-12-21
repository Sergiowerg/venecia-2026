import { useEffect, useState } from 'preact/hooks'
import { refreshUsers, login, register, errorText, REMOTE } from '../lib/store.js'
import { vibrate } from '../lib/util.js'
import { Ic } from './Ic.jsx'

const COLORS = ['#a8342a', '#2f6f73', '#27406b', '#b8862b', '#7a4e7a']

export function Login() {
  const [users, setUsers] = useState(null)
  const [mode, setMode] = useState('pick') // pick | pin | new
  const [who, setWho] = useState(null)
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState(null)
  const [name, setName] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [shake, setShake] = useState(false)
  const [nameDone, setNameDone] = useState(false)

  useEffect(() => { refreshUsers().then(u => { setUsers(u || []); if (!u?.length) setMode('new') }) }, [])

  const fail = e => { setErr(errorText(e)); setShake(true); vibrate([30, 40, 30]); setTimeout(() => setShake(false), 500); setPin('') }

  async function submit(p) {
    setBusy(true); setErr('')
    try {
      if (mode === 'pin') await login(who.id, p)
      else {
        if (pin2 === null) { setPin2(p); setPin(''); setBusy(false); return }
        if (pin2 !== p) { setPin2(null); throw { code: 'Los PIN no coinciden, vuelve a empezar' } }
        await register(name.trim(), p, color)
      }
    } catch (e) { fail(e) }
    setBusy(false)
  }

  function press(k) {
    if (busy) return
    vibrate(8)
    if (k === 'del') return setPin(pin.slice(0, -1))
    if (k === 'ok') return pin.length >= 4 && submit(pin)
    const np = (pin + k).slice(0, 8)
    setPin(np)
    setErr('')
  }

  const slots = users ? 2 - users.length : 0

  return (
    <div class="login">
      <div class="login-art"><img src="art/rialto.webp" alt="" width="900" height="1200" /></div>
      <div class="login-hero">
        <h1 class="brand">Venezia <em>a due</em></h1>
        <p class="sub">23 – 26 dicembre · solo para nosotros dos</p>
      </div>

      {users === null && <div class="loader" />}

      {users && mode === 'pick' && (
        <div class="login-card pop">
          <p class="hint">¿Quién eres?</p>
          <div class="who-list">
            {users.map(u => (
              <button class="who" key={u.id} onClick={() => { setWho(u); setMode('pin'); setPin(''); setErr('') }}>
                <span class="avatar" style={{ background: u.color }}>{u.name[0]?.toUpperCase()}</span>
                <span>{u.name}</span>
              </button>
            ))}
            {slots > 0 && (
              <button class="who add" onClick={() => { setMode('new'); setNameDone(false); setPin2(null); setPin('') }}>
                <span class="avatar"><Ic name="plus" size={22} /></span><span>Soy nuevo/a</span>
              </button>
            )}
          </div>
          {!REMOTE && <p class="tiny">Modo local: los datos se guardan solo en este móvil hasta configurar la base de datos.</p>}
        </div>
      )}

      {users && mode === 'new' && !nameDone && (
        <div class="login-card pop">
          <p class="hint">Crea tu perfil {slots === 2 ? '(1 de 2)' : '(2 de 2)'}</p>
          <input class="field big" placeholder="Tu nombre" value={name} maxLength={24} onInput={e => setName(e.currentTarget.value)} autoFocus />
          <div class="colors">
            {COLORS.map(c => <button key={c} class={'swatch' + (c === color ? ' on' : '')} style={{ background: c }} onClick={() => setColor(c)} aria-label={'Color ' + c} />)}
          </div>
          <button class="btn primary wide" disabled={name.trim().length < 2} onClick={() => { setNameDone(true); setPin2(null); setPin('') }}>Elegir PIN</button>
          {users.length > 0 && <button class="btn ghost wide" onClick={() => setMode('pick')}>Volver</button>}
        </div>
      )}

      {users && (mode === 'pin' || (mode === 'new' && nameDone)) && (
        <div class={'login-card pop' + (shake ? ' shake' : '')}>
          <p class="hint">
            {mode === 'pin' ? <>Hola <b style={{ color: who.color }}>{who.name}</b>, tu PIN</> : pin2 === null ? 'Elige un PIN (4–8 cifras)' : 'Repite el PIN'}
          </p>
          <div class="pin-dots">
            {Array.from({ length: Math.max(4, pin.length) }, (_, i) => <span key={i} class={'dot' + (i < pin.length ? ' on' : '')} />)}
          </div>
          <p class="err" role="alert">{err}</p>
          <div class="pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map(k => (
              <button key={k} class={'key' + (k === 'ok' ? ' ok' : '') + (k === 'del' ? ' del' : '')} onClick={() => press(k)} disabled={k === 'ok' && pin.length < 4}>
                {k === 'del' ? <Ic name="delete" size={24} /> : k === 'ok' ? (busy ? '…' : <Ic name="arrow-right" size={24} />) : k}
              </button>
            ))}
          </div>
          <button class="btn ghost wide" onClick={() => { setMode(users.length ? 'pick' : 'new'); setNameDone(false); setPin(''); setErr('') }}>Volver</button>
        </div>
      )}
    </div>
  )
}
