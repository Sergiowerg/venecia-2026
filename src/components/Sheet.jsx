import { useEffect, useState } from 'preact/hooks'
import { createPortal } from 'preact/compat'
import { Ic } from './Ic.jsx'

// Hoja inferior (bottom sheet) con animación; se cierra con el botón atrás de Android
export function Sheet({ open, onClose, title, children }) {
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    if (!open) return
    history.pushState({ sheet: 1 }, '')
    const onPop = () => doClose(true)
    addEventListener('popstate', onPop)
    document.body.classList.add('noscroll')
    return () => { removeEventListener('popstate', onPop); document.body.classList.remove('noscroll') }
  }, [open])
  function doClose(fromPop) {
    setClosing(true)
    setTimeout(() => { setClosing(false); onClose() }, 220)
    if (!fromPop && history.state?.sheet) history.back()
  }
  if (!open) return null
  return createPortal(
    <div class={'sheet-wrap' + (closing ? ' closing' : '')} onClick={e => e.target === e.currentTarget && doClose()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div class="grab" />
        <div class="sheet-h">
          <h2>{title}</h2>
          <button class="icon-btn" onClick={() => doClose()} aria-label="Cerrar"><Ic name="x" size={20} /></button>
        </div>
        <div class="sheet-b">{typeof children === 'function' ? children(doClose) : children}</div>
      </div>
    </div>,
    document.body
  )
}

export function Field({ label, children }) {
  return <label class="fld"><span>{label}</span>{children}</label>
}

let toastT
export function toast(msg) {
  let el = document.getElementById('toast')
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el) }
  el.textContent = msg
  el.classList.add('on')
  clearTimeout(toastT)
  toastT = setTimeout(() => el.classList.remove('on'), 1900)
}
