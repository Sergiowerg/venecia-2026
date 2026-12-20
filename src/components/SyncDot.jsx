import { useStore, sync, REMOTE } from '../lib/store.js'
import { Ic } from './Ic.jsx'

export function SyncDot() {
  const syncing = useStore(s => s.syncing)
  const error = useStore(s => s.error)
  const online = useStore(s => s.online)
  if (!REMOTE) return <span class="sync-dot local" title="Modo local: datos solo en este móvil">local</span>
  const state = !online ? 'off' : error ? 'err' : syncing ? 'busy' : 'ok'
  const title = { off: 'Sin conexión: se guarda y se sincroniza al volver', err: error, busy: 'Sincronizando…', ok: 'Sincronizado' }[state]
  return (
    <button class={'sync-dot ' + state} onClick={() => sync()} title={title} aria-label={title}>
      <Ic name={state === 'off' ? 'wifi-off' : 'refresh'} size={16} />
    </button>
  )
}
