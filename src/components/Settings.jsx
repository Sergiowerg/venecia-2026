import { useState } from 'preact/hooks'
import { useStore, NOBODY, logout, changePin, errorText, exportData, importData, sync, REMOTE, allUsers } from '../lib/store.js'
import { toast } from './Sheet.jsx'
import { Ic } from './Ic.jsx'

export function Settings() {
  const user = useStore(s => s.session?.user) || NOBODY
  const lastSync = useStore(s => s.lastSync)
  const error = useStore(s => s.error)
  useStore(s => s.users)
  const [oldP, setOld] = useState('')
  const [newP, setNew] = useState('')
  const [msg, setMsg] = useState('')

  async function doPin(e) {
    e.preventDefault()
    try { await changePin(oldP, newP); setOld(''); setNew(''); setMsg('PIN cambiado'); toast('PIN cambiado') } catch (er) { setMsg(errorText(er)) }
  }

  function doExport() {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'venezia-copia.json'; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  function doImport(e) {
    const f = e.currentTarget.files?.[0]
    if (!f) return
    f.text().then(t => {
      try { const n = importData(JSON.parse(t)); toast(`${n} elementos importados`); sync() } catch (er) { toast('Archivo no válido') }
    })
    e.currentTarget.value = ''
  }

  return (
    <div class="settings">
      <section class="card stagger" style="--i:0">
        <div class="me-row">
          <span class="avatar big" style={{ background: user.color }}>{user.name[0]?.toUpperCase()}</span>
          <div><h2>{user.name}</h2><p class="muted small">{REMOTE ? 'Sincronizado con vuestra base de datos' : 'Modo local (solo este móvil)'}</p></div>
        </div>
        <p class="muted small">Viajeros: {allUsers().map(u => u.name).join(' y ') || '—'}</p>
        {REMOTE && <p class="muted small">Última sincronización: {lastSync ? new Date(lastSync).toLocaleString('es-ES') : 'nunca'}{error ? ` · Error: ${error}` : ''}</p>}
        {REMOTE && <button class="btn ghost wide" onClick={() => sync(true)}>Sincronizar ahora</button>}
      </section>

      <section class="card stagger" style="--i:1">
        <h3 class="inl"><Ic name="key" size={18} /> Cambiar PIN</h3>
        <form class="form" onSubmit={doPin}>
          <div class="row2">
            <input class="field" inputMode="numeric" type="password" placeholder="PIN actual" value={oldP} onInput={e => setOld(e.currentTarget.value)} autoComplete="off" />
            <input class="field" inputMode="numeric" type="password" placeholder="PIN nuevo" value={newP} onInput={e => setNew(e.currentTarget.value)} autoComplete="off" />
          </div>
          <button class="btn primary wide" disabled={oldP.length < 4 || newP.length < 4}>Cambiar</button>
          {msg && <p class="muted small">{msg}</p>}
        </form>
      </section>

      <section class="card stagger" style="--i:2">
        <h3 class="inl"><Ic name="package" size={18} /> Datos</h3>
        <p class="muted small">Importa aquí el archivo de datos privados (códigos de reserva, nº de billetes…) que se guarda fuera de GitHub, o una copia de seguridad.</p>
        <label class="btn ghost wide file-btn"><Ic name="download" size={18} /> Importar archivo (.json)<input type="file" accept="application/json,.json" onChange={doImport} hidden /></label>
        <button class="btn ghost wide" onClick={doExport}><Ic name="upload" size={18} /> Exportar copia de seguridad</button>
      </section>

      <section class="card stagger" style="--i:3">
        <h3 class="inl"><Ic name="phone" size={18} /> Instalar en Android</h3>
        <ol class="steps">
          <li>Abre la web en <b>Chrome</b>.</li>
          <li>Menú de tres puntos, <b>Añadir a pantalla de inicio</b> / <b>Instalar app</b>.</li>
          <li>Se abre a pantalla completa y funciona sin conexión (mapa visto, plan, frases y reservas).</li>
        </ol>
      </section>

      <button class="btn danger wide" onClick={() => { if (confirm('¿Cerrar sesión en este móvil?')) logout() }}>Cerrar sesión</button>
      <p class="tiny center">Venezia a due · hecho con cariño para el 23–26 dic 2026</p>
    </div>
  )
}
