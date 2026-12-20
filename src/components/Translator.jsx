import { useEffect, useRef, useState } from 'preact/hooks'
import { PHRASES, VENEXIAN } from '../data/phrases.js'
import { Ic } from './Ic.jsx'
import { toast } from './Sheet.jsx'
import { vibrate } from '../lib/util.js'
import { NATIVE, nativeSpeak, nativeListen } from '../lib/native.js'

let voices = []
function loadVoices() { voices = speechSynthesis?.getVoices?.() || [] }
if (typeof speechSynthesis !== 'undefined') { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices }

export function speak(text, lang = 'it-IT', rate = 0.9) {
  if (NATIVE) return nativeSpeak(text, lang, rate).catch(() => toast('Instala la voz italiana en Ajustes de Android > Texto a voz'))
  if (typeof speechSynthesis === 'undefined') return toast('Tu móvil no permite leer en voz alta')
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang; u.rate = rate
  const v = voices.find(v => v.lang?.replace('_', '-').startsWith(lang.slice(0, 2)))
  if (v) u.voice = v
  speechSynthesis.speak(u)
}

const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)

export function Translator() {
  const [dir, setDir] = useState('es-it')
  const [txt, setTxt] = useState('')
  const [out, setOut] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [openCat, setOpenCat] = useState('basico')
  const [q, setQ] = useState('')
  const timer = useRef()
  const [from, to] = dir.split('-')

  async function translate(t) {
    if (!t.trim()) { setOut(''); return }
    // Primero: ¿está en el libro de frases? (funciona sin conexión)
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f¿?¡!.,]/g, '').trim()
    const hit = PHRASES.flatMap(c => c.items).find(p => norm(from === 'es' ? p[0] : p[1]) === norm(t))
    if (hit) { setOut(from === 'es' ? hit[1] : hit[0]); return }
    setBusy(true)
    try {
      const r = await fetch('https://api.mymemory.translated.net/get?' + new URLSearchParams({ q: t.slice(0, 450), langpair: `${from}|${to}` }))
      const j = await r.json()
      setOut(j.responseData?.translatedText || '')
    } catch { setOut('Sin conexión: usa las frases de abajo') }
    setBusy(false)
  }

  useEffect(() => { clearTimeout(timer.current); timer.current = setTimeout(() => translate(txt), 600); return () => clearTimeout(timer.current) }, [txt, dir])

  function listen() {
    const lang = from === 'es' ? 'es-ES' : 'it-IT'
    if (NATIVE) {
      setListening(true); vibrate(15)
      return nativeListen(lang, setTxt, () => setListening(false)).catch(e => { setListening(false); toast(e.message) })
    }
    if (!SR) return toast('Reconocimiento de voz no disponible')
    const r = new SR()
    r.lang = from === 'es' ? 'es-ES' : 'it-IT'
    r.interimResults = true
    r.onresult = e => setTxt([...e.results].map(x => x[0].transcript).join(''))
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    setListening(true); vibrate(15); r.start()
  }

  const filtered = q.trim() ? PHRASES.map(c => ({ ...c, items: c.items.filter(p => (p[0] + p[1]).toLowerCase().includes(q.toLowerCase())) })).filter(c => c.items.length) : PHRASES

  return (
    <div class="translator">
      <section class="card tr-box stagger" style="--i:0">
        <div class="tr-dir">
          <span class="lang"><b class="flag">{from.toUpperCase()}</b>{from === 'es' ? 'Español' : 'Italiano'}</span>
          <button class="icon-btn swap" onClick={() => { setDir(from === 'es' ? 'it-es' : 'es-it'); setTxt(out.startsWith('Sin conexión') ? '' : out); vibrate(8) }} aria-label="Cambiar idioma"><Ic name="refresh" size={20} /></button>
          <span class="lang"><b class="flag">{to.toUpperCase()}</b>{to === 'it' ? 'Italiano' : 'Español'}</span>
        </div>
        <div class="tr-in">
          <textarea class="field" rows={2} placeholder={from === 'es' ? 'Escribe o dicta en español…' : 'Scrivi o detta in italiano…'} value={txt} onInput={e => setTxt(e.currentTarget.value)} />
          <button class={'mic' + (listening ? ' on' : '')} onClick={listen} aria-label="Dictar"><Ic name="mic" size={20} /></button>
        </div>
        <div class={'tr-out' + (busy ? ' busy' : '')}>
          <p>{out || <span class="muted">La traducción aparece aquí</span>}</p>
          {out && !out.startsWith('Sin conexión') && (
            <div class="tr-act">
              <button class="icon-btn" onClick={() => speak(out, to === 'it' ? 'it-IT' : 'es-ES')} aria-label="Escuchar"><Ic name="volume" size={20} /></button>
              <button class="icon-btn" onClick={() => { navigator.clipboard?.writeText(out); toast('Copiado') }} aria-label="Copiar"><Ic name="copy" size={20} /></button>
              {to === 'it' && <button class="btn small" onClick={() => setBigText(out)}>Mostrar</button>}
            </div>
          )}
        </div>
      </section>

      <input class="field search" placeholder="Buscar frase…" value={q} onInput={e => setQ(e.currentTarget.value)} />

      <div class="phr-cats">
        {filtered.map((c, ci) => {
          const open = q.trim() || openCat === c.id
          return (
            <section key={c.id} class={'card acc stagger' + (open ? ' open' : '')} style={`--i:${ci + 1}`}>
              <button class="acc-h" onClick={() => setOpenCat(openCat === c.id ? null : c.id)} aria-expanded={!!open}>
                <span class="inl"><Ic name={c.icon} size={18} /> {c.title}</span><small class="muted">{c.items.length}</small>
              </button>
              {open && (
                <ul class="phr">
                  {c.items.map(([es, it, pr]) => (
                    <li key={it} onClick={() => { speak(it); vibrate(6) }}>
                      <div><b class="it">{it}</b><span>{es}</span><i class="muted">{pr}</i></div>
                      <Ic name="volume" size={20} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>

      <section class="card stagger" style="--i:9">
        <h3 class="inl"><Ic name="tag" size={18} /> Palabras de los carteles venecianos</h3>
        <dl class="vocab">{VENEXIAN.map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}</dl>
      </section>
      <p class="tiny center">Toca una frase para oírla en italiano. Traducción libre: MyMemory (requiere conexión).</p>
    </div>
  )
}

// Pantalla completa con el texto grande para enseñarlo al camarero
function setBigText(t) {
  const el = document.createElement('div')
  el.className = 'bigtext'
  el.textContent = t
  el.onclick = () => el.remove()
  document.body.appendChild(el)
}
