import { useEffect, useState } from 'preact/hooks'
import { lazy, Suspense } from 'preact/compat'
import { useStore, sync } from '../lib/store.js'
import { SyncDot } from './SyncDot.jsx'
import { Ic } from './Ic.jsx'
import { Login } from './Login.jsx'
import { Home } from './Home.jsx'
import { Plan } from './Plan.jsx'
import { Wallet } from './Wallet.jsx'
import { More } from './More.jsx'
import { Weather } from './Weather.jsx'
import { Translator } from './Translator.jsx'
import { Islands } from './Islands.jsx'
import { Packing } from './Packing.jsx'
import { Settings } from './Settings.jsx'

const MapView = lazy(() => import('./MapView.jsx'))
const Album = lazy(() => import('./Album.jsx').then(m => ({ default: m.Album })))

const TABS = [
  { id: 'hoy', label: 'Hoy', icon: 'house' },
  { id: 'plan', label: 'Plan', icon: 'calendar' },
  { id: 'mapa', label: 'Mapa', icon: 'map' },
  { id: 'cartera', label: 'Cartera', icon: 'ticket' },
  { id: 'mas', label: 'Más', icon: 'grid' },
]
const SUB = {
  tiempo: ['Tiempo y mareas', Weather],
  traductor: ['Traductor', Translator],
  islas: ['Murano · Torcello · Burano', Islands],
  maletas: ['Maletas', Packing],
  ajustes: ['Ajustes', Settings],
  album: ['Álbum privado', Album],
}

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '')
  const [route, q] = h.split('?')
  return { route: route || 'hoy', params: Object.fromEntries(new URLSearchParams(q || '')) }
}

export function App() {
  const session = useStore(s => s.session)
  const [{ route, params }, setR] = useState(parseHash)

  useEffect(() => {
    const on = () => { setR(parseHash()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { if (session) sync() }, [session?.token])

  if (!session) return <Login />

  const sub = SUB[route]
  const activeTab = sub ? 'mas' : route
  let page
  if (route === 'hoy') page = <Home />
  else if (route === 'plan') page = <Plan params={params} />
  else if (route === 'mapa') page = <Suspense fallback={<div class="loader" />}><MapView params={params} /></Suspense>
  else if (route === 'cartera') page = <Wallet params={params} />
  else if (route === 'mas') page = <More />
  else if (sub) { const C = sub[1]; page = <Suspense fallback={<div class="loader" />}><C params={params} /></Suspense> }
  else page = <Home />

  return (
    <div class={'shell' + (route === 'mapa' ? ' is-map' : '')}>
      {sub && (
        <header class="subbar">
          <button class="icon-btn" onClick={() => history.length > 1 ? history.back() : (location.hash = '#/mas')} aria-label="Volver"><Ic name="back" size={24} /></button>
          <h1>{sub[0]}</h1>
          <SyncDot />
        </header>
      )}
      <main class="page" key={route}>{page}</main>
      <nav class="tabbar">
        {TABS.map(t => (
          <a key={t.id} href={'#/' + t.id} class={'tab' + (activeTab === t.id ? ' on' : '')} aria-label={t.label}>
            <span class="tab-ic"><Ic name={t.icon} size={22} sw={1.6} /></span>
            <span class="tab-lb">{t.label}</span>
          </a>
        ))}
      </nav>
    </div>
  )
}
