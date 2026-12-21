// Almacén local (offline-first) + sincronización en tiempo real con Firebase (Auth + Firestore).
// Sin VITE_FIREBASE_* la app funciona en "modo local" (datos solo en este móvil).
import { useEffect, useState } from 'preact/hooks'
import { SEED } from '../data/trip.js'
import { FB_ENABLED, fb, pinPassword } from './fb.js'

export const REMOTE = FB_ENABLED

const LS = 'vad:v1'
const listeners = new Set()

// Perfiles creados con la paleta antigua: se muestran con su equivalente sobrio
const TONE = { '#ff5d73': '#a8342a', '#3fd3b5': '#2f6f73', '#7aa2ff': '#27406b', '#f6c66b': '#b8862b', '#c98bff': '#7a4e7a', '#ffb547': '#c0702a' }
export const tone = c => TONE[String(c || '').toLowerCase()] || c

let S = load()
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS))
    if (raw && raw.items) {
      if (raw.session?.user) raw.session.user.color = tone(raw.session.user.color)
      return { syncing: false, online: navigator.onLine, error: null, ...raw }
    }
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
export const NOBODY = { id: '', name: '', color: '#ffffff' }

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

// ---------- errores ----------
const fail = code => { const e = new Error(code); e.code = code; return e }

export function errorText(e) {
  const m = String(e?.code || e?.message || e)
  return ({
    BAD_PIN: 'PIN incorrecto',
    LOCKED: 'Demasiados intentos. Espera unos minutos.',
    FULL: 'Ya hay dos personas registradas',
    PIN_FORMAT: 'El PIN debe tener de 4 a 8 cifras',
    NAME_FORMAT: 'Nombre de 2 a 24 letras',
    NO_USER: 'Usuario no encontrado',
    SESSION_INVALID: 'Sesión caducada',
    OFFLINE: 'Sin conexión',
    'auth/invalid-credential': 'PIN incorrecto',
    'auth/wrong-password': 'PIN incorrecto',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
    'auth/network-request-failed': 'Sin conexión',
    'permission-denied': 'Sin permiso (¿perfil no autorizado?)',
    VAULT_REWRAP: 'PIN cambiado, pero el álbum sigue con el PIN anterior: úsalo para abrirlo.',
    unavailable: 'Sin conexión',
  })[m] || (m.includes('Failed to fetch') ? 'Sin conexión' : m)
}
function authErr(e) {
  const c = e?.code || ''
  if (c === 'auth/invalid-credential' || c === 'auth/wrong-password' || c === 'auth/invalid-login-credentials') return fail('BAD_PIN')
  if (c === 'auth/too-many-requests') return fail('LOCKED')
  if (c === 'auth/network-request-failed') return fail('OFFLINE')
  return e
}

// ---------- auth ----------
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}

async function membersRef() {
  const { F, db } = await fb()
  return F.doc(db, 'meta', 'members')
}

export async function refreshUsers() {
  if (!REMOTE) return S.localUsers.map(({ pinHash, salt, ...u }) => u)
  try {
    const { F } = await fb()
    const snap = await F.getDoc(await membersRef())
    const users = (snap.exists() ? snap.data().users : []).map(u => ({ id: u.uid, name: u.name, color: tone(u.color), login: u.login }))
    set({ users })
    return users
  } catch { return S.users }
}

export async function register(name, pin, color) {
  if (!/^\d{4,8}$/.test(pin)) throw fail('PIN_FORMAT')
  name = name.trim()
  if (name.length < 2 || name.length > 24) throw fail('NAME_FORMAT')
  if (REMOTE) {
    const { A, F, auth, db } = await fb()
    if ((await refreshUsers()).length >= 2) throw fail('FULL')
    const login = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '@venezia-a-due.app'
    let cred
    try { cred = await A.createUserWithEmailAndPassword(auth, login, pinPassword(pin, login)) } catch (e) { throw authErr(e) }
    const uid = cred.user.uid
    const profile = { uid, name, color, login }
    try {
      await F.runTransaction(db, async tx => {
        const ref = F.doc(db, 'meta', 'members')
        const snap = await tx.get(ref)
        if (!snap.exists()) tx.set(ref, { uids: [uid], users: [profile] })
        else {
          const d = snap.data()
          if (d.uids.length >= 2) throw fail('FULL')
          tx.set(ref, { uids: [...d.uids, uid], users: [...d.users, profile] })
        }
      })
    } catch (e) {
      await A.deleteUser(cred.user).catch(() => {})
      throw e.code === 'FULL' || e.code === 'permission-denied' ? fail('FULL') : e
    }
    set({ session: { token: 'fb', user: { id: uid, name, color } } })
    await refreshUsers()
  } else {
    if (S.localUsers.length >= 2) throw fail('FULL')
    const salt = Math.random().toString(36).slice(2)
    const u = { id: 'u-' + Date.now().toString(36), name, color, salt, pinHash: await sha(salt + pin) }
    set({ localUsers: [...S.localUsers, u], session: { token: 'local', user: { id: u.id, name: u.name, color } } })
  }
  await afterLogin()
}

export async function login(userId, pin) {
  if (REMOTE) {
    const { A, auth } = await fb()
    const u = S.users.find(x => x.id === userId) || (await refreshUsers()).find(x => x.id === userId)
    if (!u) throw fail('NO_USER')
    try { await A.signInWithEmailAndPassword(auth, u.login, pinPassword(pin, u.login)) } catch (e) { throw authErr(e) }
    set({ session: { token: 'fb', user: { id: u.id, name: u.name, color: tone(u.color) } } })
  } else {
    const u = S.localUsers.find(x => x.id === userId)
    if (!u) throw fail('NO_USER')
    if ((await sha(u.salt + pin)) !== u.pinHash) throw fail('BAD_PIN')
    set({ session: { token: 'local', user: { id: u.id, name: u.name, color: tone(u.color) } } })
  }
  await afterLogin()
}

export async function changePin(oldPin, newPin) {
  if (!/^\d{4,8}$/.test(newPin)) throw fail('PIN_FORMAT')
  if (REMOTE) {
    const { A, auth } = await fb()
    const user = auth.currentUser
    if (!user) throw fail('SESSION_INVALID')
    try {
      await A.reauthenticateWithCredential(user, A.EmailAuthProvider.credential(user.email, pinPassword(oldPin, user.email)))
      await A.updatePassword(user, pinPassword(newPin, user.email))
    } catch (e) { throw authErr(e) }
    // La llave del álbum privado va protegida con el PIN: se vuelve a cifrar con el nuevo
    try { const v = await import('./vault.js'); await v.rewrapPin(oldPin, newPin) } catch { throw fail('VAULT_REWRAP') }
    return
  }
  const u = S.localUsers.find(x => x.id === S.session.user.id)
  if ((await sha(u.salt + oldPin)) !== u.pinHash) throw fail('BAD_PIN')
  const salt = Math.random().toString(36).slice(2)
  const h = await sha(salt + newPin)
  set({ localUsers: S.localUsers.map(x => x.id === u.id ? { ...x, salt, pinHash: h } : x) })
}

export async function logout() {
  stopLive()
  import('./vault.js').then(v => { v.lock(); v.clearCache() }).catch(() => {})
  if (REMOTE) { const { A, auth } = await fb(); A.signOut(auth).catch(() => {}) }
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
  startLive()
  await sync()
}

// ---------- sincronización ----------
// Bajada: escucha en tiempo real la colección "items" (lo que cambia la otra persona aparece al instante).
// Subida: los cambios locales se marcan "dirty" y se envían en lote; si no hay red, se reintentan.
let unsub = null, seededRemote = false
function stopLive() { if (unsub) { unsub(); unsub = null } }

async function startLive() {
  if (!REMOTE || unsub) return
  const { F, db, auth } = await fb()
  if (!auth.currentUser || unsub) return
  unsub = F.onSnapshot(F.collection(db, 'items'), { includeMetadataChanges: false }, snap => {
    const items = { ...S.items }
    for (const ch of snap.docChanges()) {
      if (ch.type === 'removed') continue
      const id = ch.doc.id
      if (items[id]?.dirty) continue
      const d = ch.doc.data()
      items[id] = { id, kind: d.kind, data: d.data || {}, deleted: !!d.deleted, updated_at: d.updated_at, updated_by: d.updated_by, dirty: 0 }
    }
    denied = 0
    const patch = { items, error: null }
    if (!snap.metadata.fromCache) {
      patch.lastSync = new Date().toISOString(); patch.online = true
      if (!seededRemote) {
        seededRemote = true
        const have = new Set(snap.docs.map(d => d.id))
        const missing = SEED.filter(s => !have.has(s.id))
        if (missing.length) pushSeeds(missing)
      }
    }
    set(patch)
  }, err => {
    unsub = null
    set({ error: errorText(err) })
    // Justo tras registrarse, la regla de miembros puede tardar un instante: reintenta antes de cerrar sesión
    if (err.code === 'permission-denied') {
      if (++denied >= 4) { denied = 0; set({ session: null }) } else setTimeout(startLive, 1500 * denied)
    } else setTimeout(startLive, 5000)
  })
}
let denied = 0

// Semillas (plan y reservas iniciales): solo si el servidor aún no las tiene; nunca pisan ediciones.
async function pushSeeds(missing) {
  const { F, db, auth } = await fb()
  for (const s of missing) {
    try {
      await F.runTransaction(db, async tx => {
        const ref = F.doc(db, 'items', s.id)
        if ((await tx.get(ref)).exists()) return
        tx.set(ref, { kind: s.kind, data: s.data, deleted: false, updated_at: new Date().toISOString(), updated_by: auth.currentUser.uid })
      })
    } catch {}
  }
}

let syncT, syncing = false, again = false
export function queueSync(ms = 500) {
  if (!REMOTE) return
  clearTimeout(syncT)
  syncT = setTimeout(() => sync(), ms)
}

const timeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(fail('OFFLINE')), ms))])

export async function sync() {
  if (!REMOTE || !S.session) return
  if (syncing) { again = true; return }
  syncing = true
  set({ syncing: true })
  try {
    const { F, db, auth } = await fb()
    if (!auth.currentUser) { await auth.authStateReady?.() }
    if (!auth.currentUser) { set({ session: null }); return }
    startLive()
    const dirty = Object.values(S.items).filter(i => i.dirty)
    for (let k = 0; k < dirty.length; k += 400) {
      const batch = F.writeBatch(db)
      for (const i of dirty.slice(k, k + 400)) {
        batch.set(F.doc(db, 'items', i.id), { kind: i.kind, data: i.data, deleted: !!i.deleted, updated_at: i.updated_at, updated_by: auth.currentUser.uid })
      }
      await timeout(batch.commit(), 15000)
    }
    if (dirty.length) {
      const items = { ...S.items }
      for (const d of dirty) if (items[d.id]?.dirty === d.dirty) items[d.id] = { ...items[d.id], dirty: 0 }
      set({ items, lastSync: new Date().toISOString() })
    }
    set({ error: null })
    refreshUsers()
  } catch (e) {
    set({ error: errorText(e) })
  } finally {
    syncing = false
    set({ syncing: false })
    if (again) { again = false; setTimeout(() => sync(), 50) }
  }
}

// Al abrir: recupera la sesión de Firebase guardada en el móvil y conecta el tiempo real
if (typeof window !== 'undefined') {
  if (REMOTE && S.session) {
    fb().then(({ A, auth }) => A.onAuthStateChanged(auth, u => {
      if (u) { startLive(); sync() } else if (S.session) set({ session: null })
    }))
  }
  window.addEventListener('online', () => { set({ online: true }); sync() })
  window.addEventListener('offline', () => set({ online: false }))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sync())
  setInterval(() => document.visibilityState === 'visible' && Object.values(S.items).some(i => i.dirty) && sync(), 20000)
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
