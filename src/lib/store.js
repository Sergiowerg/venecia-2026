// Almacén local (offline-first) + sincronización con Supabase vía RPC.
// Sin VITE_SUPABASE_* la app funciona en "modo local" (datos solo en este móvil).
import { useEffect, useState } from 'preact/hooks'
import { SEED } from '../data/trip.js'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const REMOTE = !!(URL_ && KEY)

const LS = 'vad:v1'
const listeners = new Set()

let S = load()
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS))
    if (raw && raw.items) return { syncing: false, online: navigator.onLine, error: null, ...raw }
  } catch {}
  return { items: {}, lastSync: null, session: null, users: [], localUsers: [], seeded: false, syncing: false, online: navigator.onLine, error: null }
}
let saveT
function persist() {
  clearTimeout(saveT)
  saveT = setTimeout(() => {
    const { syncing, online, error, ...rest } = S
    try { localStorage.setItem(LS, JSON.stringify(rest)) } catch {}
  }, 120)
}
function set(patch) {
  S = { ...S, ...patch }
  persist()
  listeners.forEach(l => l(S))
}
export const getState = () => S

export function useStore(sel = s => s) {
  const [v, setV] = useState(() => sel(S))
  useEffect(() => {
    const l = s => setV(sel(s))
    listeners.add(l)
    l(S)
    return () => listeners.delete(l)
  }, [])
  return v
}

// ---------- items ----------
export function list(kind) {
  return Object.values(S.items).filter(i => i.kind === kind && !i.deleted).map(i => ({ id: i.id, ...i.data, _by: i.updated_by, _at: i.updated_at }))
}
export function useList(kind) {
  useStore(s => s.items)
  return list(kind)
}
export function getItem(id) { const i = S.items[id]; return i && !i.deleted ? { id, ...i.data } : null }

let rev = 0
export function upsert(kind, id, data) {
  id = id || kind + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  const prev = S.items[id]
  const clean = { ...data }; delete clean.id; Object.keys(clean).forEach(k => k.startsWith('_') && delete clean[k])
  const item = { id, kind, data: { ...(prev?.data || {}), ...clean }, deleted: false, updated_at: new Date().toISOString(), updated_by: S.session?.user?.id, dirty: ++rev }
  set({ items: { ...S.items, [id]: item } })
  queueSync()
  return id
}
export function remove(id) {
  const prev = S.items[id]
  if (!prev) return
  set({ items: { ...S.items, [id]: { ...prev, deleted: true, updated_at: new Date().toISOString(), dirty: ++rev } } })
  queueSync()
}

// ---------- RPC ----------
async function rpc(fn, args = {}) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    // Claves antiguas (JWT "eyJ…") van también en Authorization; las nuevas "sb_publishable_…" solo en apikey
    headers: { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}), 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  const txt = await r.text()
  const body = txt ? JSON.parse(txt) : null
  if (!r.ok) {
    const msg = body?.message || r.statusText
    const e = new Error(msg); e.code = msg; throw e
  }
  if (body && typeof body === 'object' && body.error) { const e = new Error(body.error); e.code = body.error; throw e }
  return body
}

export function errorText(e) {
  const m = String(e?.code || e?.message || e)
  if (m.startsWith('LOCKED')) return `Demasiados intentos. Espera ${m.split(':')[1] || 15} min.`
  return ({
    BAD_PIN: 'PIN incorrecto',
    FULL: 'Ya hay dos personas registradas 💑',
    PIN_FORMAT: 'El PIN debe tener de 4 a 8 cifras',
    NAME_FORMAT: 'Nombre de 2 a 24 letras',
    NO_USER: 'Usuario no encontrado',
    SESSION_INVALID: 'Sesión caducada',
  })[m] || (m.includes('Failed to fetch') ? 'Sin conexión' : m)
}

// ---------- auth ----------
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}

export async function refreshUsers() {
  if (!REMOTE) return S.localUsers.map(({ pinHash, salt, ...u }) => u)
  try {
    const st = await rpc('app_status')
    set({ users: st.users })
    return st.users
  } catch { return S.users }
}

export async function register(name, pin, color) {
  if (!/^\d{4,8}$/.test(pin)) throw { code: 'PIN_FORMAT' }
  if (REMOTE) {
    const r = await rpc('app_register', { p_name: name, p_pin: pin, p_color: color })
    set({ session: r })
    await refreshUsers()
  } else {
    if (S.localUsers.length >= 2) throw { code: 'FULL' }
    const salt = Math.random().toString(36).slice(2)
    const u = { id: 'u-' + Date.now().toString(36), name: name.trim(), color, salt, pinHash: await sha(salt + pin) }
    set({ localUsers: [...S.localUsers, u], session: { token: 'local', user: { id: u.id, name: u.name, color } } })
  }
  await afterLogin()
}

export async function login(userId, pin) {
  if (REMOTE) {
    const r = await rpc('app_login', { p_user: userId, p_pin: pin })
    set({ session: r })
  } else {
    const u = S.localUsers.find(x => x.id === userId)
    if (!u) throw { code: 'NO_USER' }
    if ((await sha(u.salt + pin)) !== u.pinHash) throw { code: 'BAD_PIN' }
    set({ session: { token: 'local', user: { id: u.id, name: u.name, color: u.color } } })
  }
  await afterLogin()
}

export async function changePin(oldPin, newPin) {
  if (!/^\d{4,8}$/.test(newPin)) throw { code: 'PIN_FORMAT' }
  if (REMOTE) return rpc('app_change_pin', { p_token: S.session.token, p_old: oldPin, p_new: newPin })
  const u = S.localUsers.find(x => x.id === S.session.user.id)
  if ((await sha(u.salt + oldPin)) !== u.pinHash) throw { code: 'BAD_PIN' }
  const salt = Math.random().toString(36).slice(2)
  set({ localUsers: S.localUsers.map(x => x.id === u.id ? { ...x, salt, pinHash: '' } : x) })
  const h = await sha(salt + newPin)
  set({ localUsers: S.localUsers.map(x => x.id === u.id ? { ...x, salt, pinHash: h } : x) })
}

export async function logout() {
  if (REMOTE && S.session) rpc('app_logout', { p_token: S.session.token }).catch(() => {})
  set({ session: null })
}

export function allUsers() {
  return REMOTE ? S.users : S.localUsers.map(({ pinHash, salt, ...u }) => u)
}

async function afterLogin() {
  if (!REMOTE) {
    if (!S.seeded) {
      const items = { ...S.items }
      for (const s of SEED) if (!items[s.id]) items[s.id] = { ...s, deleted: false, updated_at: new Date().toISOString() }
      set({ items, seeded: true })
    }
    return
  }
  await sync(true)
}

// ---------- sync ----------
let syncT, syncing = false, again = false
export function queueSync(ms = 700) {
  if (!REMOTE) return
  clearTimeout(syncT)
  syncT = setTimeout(() => sync(), ms)
}

export async function sync(full = false) {
  if (!REMOTE || !S.session) return
  if (syncing) { again = true; return }
  syncing = true
  set({ syncing: true })
  try {
    const dirty = Object.values(S.items).filter(i => i.dirty)
    if (dirty.length) {
      await rpc('app_push', { p_token: S.session.token, p_items: dirty.map(({ id, kind, data, deleted }) => ({ id, kind, data, deleted })) })
      const items = { ...S.items }
      for (const d of dirty) if (items[d.id]?.dirty === d.dirty) items[d.id] = { ...items[d.id], dirty: 0 }
      set({ items })
    }
    // De vez en cuando, descarga completa para no perder nada por carreras de reloj
    const since = full || !S.lastSync || Math.random() < 0.08 ? null : S.lastSync
    const r = await rpc('app_pull', { p_token: S.session.token, p_since: since })
    const items = since ? { ...S.items } : Object.fromEntries(Object.entries(S.items).filter(([, i]) => i.dirty))
    for (const it of r.items) {
      if (items[it.id]?.dirty) continue
      items[it.id] = { ...it, dirty: 0 }
    }
    set({ items, lastSync: r.now, error: null, online: true })
    if (!since) {
      // Semillas: solo las que el servidor no tiene todavía (no pisa ediciones)
      const missing = SEED.filter(s => !items[s.id])
      if (missing.length) {
        await rpc('app_push', { p_token: S.session.token, p_items: missing, p_only_new: true })
        again = true
      }
    }
    refreshUsers()
  } catch (e) {
    if (String(e.code).includes('SESSION_INVALID')) set({ session: null })
    set({ error: errorText(e) })
  } finally {
    syncing = false
    set({ syncing: false })
    if (again) { again = false; setTimeout(() => sync(), 50) }
  }
}

// Sincroniza al volver a la app, al recuperar conexión y cada 20 s si está visible
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { set({ online: true }); sync() })
  window.addEventListener('offline', () => set({ online: false }))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sync())
  setInterval(() => document.visibilityState === 'visible' && sync(), 20000)
}

// ---------- copia de seguridad / datos privados ----------
export function exportData() {
  const items = Object.values(S.items).filter(i => !i.deleted).map(({ id, kind, data }) => ({ id, kind, data }))
  return { app: 'venezia-a-due', exported: new Date().toISOString(), items }
}

// Acepta {items:[{id, kind, data}]} — combina los campos de data con lo existente.
export function importData(json) {
  const arr = Array.isArray(json) ? json : json.items
  if (!Array.isArray(arr)) throw new Error('Formato no válido')
  let n = 0
  for (const it of arr) {
    if (!it.id || !it.kind || typeof it.data !== 'object') continue
    const base = !S.items[it.id] || S.items[it.id].deleted ? SEED.find(s => s.id === it.id)?.data : null
    upsert(it.kind, it.id, { ...(base || {}), ...it.data }); n++
  }
  return n
}
