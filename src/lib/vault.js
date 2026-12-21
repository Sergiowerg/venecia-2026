// Álbum privado con cifrado de extremo a extremo.
//
// · Cada persona tiene un par de llaves ECDH P-256. La privada se guarda en Firestore
//   cifrada con una llave derivada de su PIN (PBKDF2-SHA256, 600 000 iteraciones).
// · El álbum usa una única llave AES-256-GCM. Se guarda "envuelta" para cada persona
//   (ECDH + HKDF entre la llave del que la comparte y la del que la recibe).
// · Fotos, vídeos, miniaturas y datos (fecha, tipo, nombre) se cifran en el móvil antes
//   de subirse; a Firebase/Google solo llegan bytes ilegibles.
// · Las llaves descifradas viven solo en memoria: el álbum se bloquea al salir de la app
//   un rato o al cerrar sesión, y para abrirlo hay que volver a poner el PIN.
import { fb, pinPassword } from './fb.js'
import { encodeImage, compressVideo, PHOTO_MAX, PHOTO_Q } from './compress.js'
import { getState } from './store.js'

const S = crypto.subtle
const ITER = 600000
const CHUNK = 900000                 // bytes por trozo (Firestore admite ~1 MiB por documento)
export const MAX_VIDEO = 50 * 1024 * 1024
export const QUOTA = 900 * 1024 * 1024 // margen bajo el 1 GiB gratuito de Firestore
const THUMB_MAX = 400
// Vídeo original que se acepta (se recomprime en el móvil); lo que se sube no pasa de MAX_VIDEO
export const MAX_VIDEO_IN = 4 * 1024 * 1024 * 1024

const te = new TextEncoder(), td = new TextDecoder()
const rnd = n => crypto.getRandomValues(new Uint8Array(n))
const err = code => Object.assign(new Error(code), { code })

// ---------- estado en memoria ----------
let mem = null // { uid, priv, pub, album }
const subs = new Set()
export const vaultState = () => mem ? (mem.album ? 'open' : 'waiting') : 'locked'
export function onVault(fn) { subs.add(fn); return () => subs.delete(fn) }
const emit = () => subs.forEach(f => f(vaultState()))

export function lock() {
  mem = null
  thumbs.forEach(u => URL.revokeObjectURL(u)); thumbs.clear()
  stopPartnerWatch()
  emit()
}

// Bloqueo automático si la app pasa más de 2 minutos en segundo plano
let hiddenAt = 0
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now()
  else if (mem && hiddenAt && Date.now() - hiddenAt > 120000) lock()
})

// ---------- utilidades criptográficas ----------
async function pinKey(pin, salt) {
  const base = await S.importKey('raw', te.encode('vad-album:' + pin), 'PBKDF2', false, ['deriveKey'])
  return S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey'])
}
async function pairKey(priv, pubJwk, a, b) {
  const pub = await S.importKey('jwk', JSON.parse(pubJwk), { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const bits = await S.deriveBits({ name: 'ECDH', public: pub }, priv, 256)
  const hk = await S.importKey('raw', bits, 'HKDF', false, ['deriveKey'])
  const info = te.encode('vad-album-v1:' + [a, b].sort().join(':'))
  return S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info }, hk, { name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey'])
}
async function seal(key, data, ad) {
  const iv = rnd(12)
  const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(ad) }, key, data))
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12)
  return out
}
async function open(key, buf, ad) {
  return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12), additionalData: te.encode(ad) }, key, buf.slice(12)))
}
const bytes = (F, u8) => F.Bytes.fromUint8Array(u8)
const u8 = b => b.toUint8Array()

// ---------- desbloqueo ----------
async function verifyPin(pin) {
  const { A, auth } = await fb()
  const user = auth.currentUser
  if (!user) throw err('SESSION_INVALID')
  try { await A.reauthenticateWithCredential(user, A.EmailAuthProvider.credential(user.email, pinPassword(pin, user.email))) }
  catch (e) {
    const c = e?.code || ''
    if (c === 'auth/too-many-requests') throw err('LOCKED')
    if (c === 'auth/network-request-failed') throw err('OFFLINE')
    throw err('BAD_PIN')
  }
}

export async function unlock(pin) {
  const { F, db, auth } = await fb()
  const uid = auth.currentUser?.uid
  if (!uid) throw err('SESSION_INVALID')
  const vref = F.doc(db, 'vault', uid)
  const vs = await F.getDoc(vref)
  let priv, pub
  if (!vs.exists()) {
    await verifyPin(pin) // primera vez: confirma el PIN antes de proteger la llave con él
    const kp = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
    const salt = rnd(16), k = await pinKey(pin, salt), iv = rnd(12)
    const w = new Uint8Array(await S.wrapKey('pkcs8', kp.privateKey, k, { name: 'AES-GCM', iv }))
    pub = JSON.stringify(await S.exportKey('jwk', kp.publicKey))
    await F.setDoc(vref, { v: 1, pub, salt: bytes(F, salt), iv: bytes(F, iv), wpriv: bytes(F, w) })
    priv = await S.importKey('pkcs8', await S.exportKey('pkcs8', kp.privateKey), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])
  } else {
    const d = vs.data()
    pub = d.pub
    try {
      const k = await pinKey(pin, u8(d.salt))
      priv = await S.unwrapKey('pkcs8', u8(d.wpriv), k, { name: 'AES-GCM', iv: u8(d.iv) }, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])
    } catch { throw err('BAD_PIN') }
  }
  mem = { uid, priv, pub, album: null }
  mem.album = await loadAlbumKey(false)
  if (!mem.album) mem.album = await createAlbumKeyIfFirst()
  emit()
  startPartnerWatch()
  return vaultState()
}

async function memberUids() {
  const { F, db } = await fb()
  const s = await F.getDoc(F.doc(db, 'meta', 'members'))
  return s.exists() ? s.data().uids : []
}

async function loadAlbumKey(extractable) {
  const { F, db } = await fb()
  const s = await F.getDoc(F.doc(db, 'albumkey', mem.uid))
  if (!s.exists()) return null
  const d = s.data()
  const fromPub = d.from === mem.uid ? mem.pub : (await F.getDoc(F.doc(db, 'vault', d.from))).data()?.pub
  if (!fromPub) return null
  const k = await pairKey(mem.priv, fromPub, d.from, mem.uid)
  return S.unwrapKey('raw', u8(d.wk), k, { name: 'AES-GCM', iv: u8(d.iv) }, { name: 'AES-GCM', length: 256 }, extractable, ['encrypt', 'decrypt'])
}

async function wrapFor(albumRaw, toUid, toPub) {
  const { F } = await fb()
  const k = await pairKey(mem.priv, toPub, mem.uid, toUid)
  const iv = rnd(12)
  const wk = new Uint8Array(await S.wrapKey('raw', albumRaw, k, { name: 'AES-GCM', iv }))
  return { from: mem.uid, iv: bytes(F, iv), wk: bytes(F, wk) }
}

// Crea la llave del álbum solo si nadie la ha creado aún (transacción: evita dos llaves distintas)
async function createAlbumKeyIfFirst() {
  const { F, db } = await fb()
  const uids = await memberUids()
  const ext = await S.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  const mine = await wrapFor(ext, mem.uid, mem.pub)
  const created = await F.runTransaction(db, async tx => {
    const snaps = await Promise.all(uids.map(u => tx.get(F.doc(db, 'albumkey', u))))
    if (snaps.some(s => s.exists())) return false
    tx.set(F.doc(db, 'albumkey', mem.uid), mine)
    return true
  })
  if (!created) return loadAlbumKey(false) // otra persona la creó: hay que esperar a que la comparta
  return S.importKey('raw', await S.exportKey('raw', ext), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

// Mientras el álbum está abierto, comparte la llave con la otra persona en cuanto tenga su par de llaves
let partnerUnsub = null
function stopPartnerWatch() { if (partnerUnsub) { partnerUnsub(); partnerUnsub = null } }
async function startPartnerWatch() {
  const { F, db } = await fb()
  stopPartnerWatch()
  partnerUnsub = F.onSnapshot(F.collection(db, 'vault'), async snap => {
    if (!mem) return
    if (!mem.album) { mem.album = await loadAlbumKey(false).catch(() => null); if (mem.album) emit(); return }
    for (const d of snap.docs) {
      if (d.id === mem.uid) continue
      const has = await F.getDoc(F.doc(db, 'albumkey', d.id))
      if (has.exists()) continue
      const ext = await loadAlbumKey(true)
      if (ext) await F.setDoc(F.doc(db, 'albumkey', d.id), await wrapFor(ext, d.id, d.data().pub)).catch(() => {})
    }
  }, () => {})
  // Si estamos esperando la llave, también escuchamos nuestro propio sobre
  if (!mem.album) {
    const un = F.onSnapshot(F.doc(db, 'albumkey', mem.uid), async s => {
      if (s.exists() && mem && !mem.album) { mem.album = await loadAlbumKey(false).catch(() => null); if (mem.album) { emit(); un() } }
    }, () => {})
    const prev = partnerUnsub
    partnerUnsub = () => { prev(); un() }
  }
}

// Al cambiar el PIN: vuelve a proteger la llave privada con el nuevo
export async function rewrapPin(oldPin, newPin) {
  const { F, db, auth } = await fb()
  const uid = auth.currentUser?.uid
  const ref = F.doc(db, 'vault', uid)
  const s = await F.getDoc(ref)
  if (!s.exists()) return
  const d = s.data()
  const kOld = await pinKey(oldPin, u8(d.salt))
  const priv = await S.unwrapKey('pkcs8', u8(d.wpriv), kOld, { name: 'AES-GCM', iv: u8(d.iv) }, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const salt = rnd(16), iv = rnd(12)
  const w = new Uint8Array(await S.wrapKey('pkcs8', priv, await pinKey(newPin, salt), { name: 'AES-GCM', iv }))
  await F.setDoc(ref, { v: 1, pub: d.pub, salt: bytes(F, salt), iv: bytes(F, iv), wpriv: bytes(F, w) })
}

// ---------- caché local (solo bytes cifrados) ----------
let idbP
function idb() {
  return idbP ||= new Promise((res, rej) => {
    const r = indexedDB.open('vad-album', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('c')
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
async function cacheGet(k) {
  const db = await idb()
  return new Promise(res => { const q = db.transaction('c').objectStore('c').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null) })
}
async function cachePut(k, v) {
  const db = await idb()
  return new Promise(res => { const t = db.transaction('c', 'readwrite'); t.objectStore('c').put(v, k); t.oncomplete = res; t.onerror = res })
}
async function cacheDel(prefix, n) {
  const db = await idb()
  const t = db.transaction('c', 'readwrite')
  for (let i = 0; i < n; i++) t.objectStore('c').delete(prefix + ':' + i)
}
export async function clearCache() {
  const db = await idb()
  await new Promise(res => { const t = db.transaction('c', 'readwrite'); t.objectStore('c').clear(); t.oncomplete = res; t.onerror = res })
}

// ---------- preparar archivos ----------

function videoFrame(file) {
  return new Promise((res, rej) => {
    const v = document.createElement('video')
    const url = URL.createObjectURL(file)
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url
    const done = x => { URL.revokeObjectURL(url); x }
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2) }
    v.onseeked = async () => {
      try { const bm = await createImageBitmap(v); done(); res({ bm, dur: v.duration, w: v.videoWidth, h: v.videoHeight }) } catch (e) { done(); rej(e) }
    }
    v.onerror = () => { done(); rej(err('VIDEO_READ')) }
  })
}

// Sube un archivo comprimido y cifrado. onProgress(0..1, fase)
export async function upload(file, onProgress = () => {}) {
  if (!mem?.album) throw err('LOCKED_ALBUM')
  const { F, db } = await fb()
  const isVideo = file.type.startsWith('video/')
  let data, thumb, meta
  if (isVideo) {
    if (file.size > MAX_VIDEO_IN) throw err('TOO_BIG')
    const fr = await videoFrame(file).catch(() => null)
    thumb = fr ? (await encodeImage(fr.bm, THUMB_MAX, 0.7)).u8 : new Uint8Array()
    onProgress(0, 'Comprimiendo')
    const small = await compressVideo(file, p => onProgress(p * 0.7, 'Comprimiendo'))
    // Si no se puede comprimir (o no gana nada) se sube el original, si cabe
    const use = small && small.blob.size < file.size ? small.blob : file
    if (use.size > MAX_VIDEO) throw err(small ? 'TOO_LONG' : 'TOO_BIG')
    data = new Uint8Array(await use.arrayBuffer())
    meta = { kind: 'video', mime: use.type || 'video/mp4', name: file.name.replace(/\.\w+$/, '') + (use === file ? (file.name.match(/\.\w+$/)?.[0] || '.mp4') : '.mp4'), taken: file.lastModified || Date.now(), w: small?.w || fr?.w, h: small?.h || fr?.h, dur: small?.dur || fr?.dur, orig: file.size }
  } else {
    // Se vuelve a codificar en WebP: quita EXIF/GPS y ocupa mucho menos
    onProgress(0, 'Comprimiendo')
    const bm = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const big = await encodeImage(bm, PHOTO_MAX, PHOTO_Q)
    thumb = (await encodeImage(bm, THUMB_MAX, 0.7)).u8
    data = big.u8
    meta = { kind: 'photo', mime: big.mime, name: file.name.replace(/\.\w+$/, '') + '.jpg', taken: file.lastModified || Date.now(), w: big.w, h: big.h, orig: file.size }
  }
  const ref = F.doc(F.collection(db, 'album'))
  const id = ref.id
  const n = Math.max(1, Math.ceil(data.length / CHUNK))
  const base = isVideo ? 0.7 : 0.1
  for (let i = 0; i < n; i++) {
    const ct = await seal(mem.album, data.subarray(i * CHUNK, (i + 1) * CHUNK), `${id}:${i}`)
    await F.setDoc(F.doc(db, 'album', id, 'c', String(i)), { d: bytes(F, ct) })
    cachePut(`${id}:${i}`, ct)
    onProgress(base + (1 - base) * (i + 1) / (n + 1), 'Subiendo')
  }
  await F.setDoc(ref, {
    by: mem.uid, at: F.serverTimestamp(), n, size: data.length,
    thumb: bytes(F, await seal(mem.album, thumb, `${id}:thumb`)),
    meta: bytes(F, await seal(mem.album, te.encode(JSON.stringify(meta)), `${id}:meta`)),
  })
  onProgress(1)
  return id
}

// ---------- leer ----------
export function watchAlbum(cb) {
  let un = () => {}
  fb().then(({ F, db }) => {
    un = F.onSnapshot(F.query(F.collection(db, 'album'), F.orderBy('at', 'desc')), async snap => {
      if (!mem?.album) return
      const list = []
      for (const d of snap.docs) {
        const x = d.data()
        try {
          const meta = JSON.parse(td.decode(await open(mem.album, u8(x.meta), `${d.id}:meta`)))
          list.push({ id: d.id, by: x.by, at: x.at?.toMillis?.() || Date.now(), n: x.n, size: x.size, meta, thumbBytes: x.thumb })
        } catch { /* elemento dañado o de otra llave: se ignora */ }
      }
      list.sort((a, b) => (b.meta.taken || b.at) - (a.meta.taken || a.at))
      cb(list)
    }, e => cb(null, e))
  })
  return () => un()
}

const thumbs = new Map()
export async function thumbUrl(item) {
  if (thumbs.has(item.id)) return thumbs.get(item.id)
  const raw = await open(mem.album, u8(item.thumbBytes), `${item.id}:thumb`)
  const url = raw.length ? URL.createObjectURL(new Blob([raw], { type: raw[0] === 0xff ? 'image/jpeg' : 'image/webp' })) : ''
  thumbs.set(item.id, url)
  return url
}

export async function fetchBlob(item, onProgress = () => {}) {
  if (!mem?.album) throw err('LOCKED_ALBUM')
  const { F, db } = await fb()
  const parts = []
  for (let i = 0; i < item.n; i++) {
    let ct = await cacheGet(`${item.id}:${i}`)
    if (!ct) {
      const s = await F.getDoc(F.doc(db, 'album', item.id, 'c', String(i)))
      if (!s.exists()) throw err('MISSING')
      ct = u8(s.data().d)
      cachePut(`${item.id}:${i}`, ct)
    }
    parts.push(await open(mem.album, ct, `${item.id}:${i}`))
    onProgress((i + 1) / item.n)
  }
  return new Blob(parts, { type: item.meta.mime })
}

export async function remove(item) {
  const { F, db } = await fb()
  await F.deleteDoc(F.doc(db, 'album', item.id))
  for (let i = 0; i < item.n; i++) await F.deleteDoc(F.doc(db, 'album', item.id, 'c', String(i))).catch(() => {})
  cacheDel(item.id, item.n)
  const u = thumbs.get(item.id); if (u) { URL.revokeObjectURL(u); thumbs.delete(item.id) }
}

export function vaultError(e) {
  return ({
    BAD_PIN: 'PIN incorrecto. Si lo cambiaste hace poco y no funciona, prueba el anterior.',
    LOCKED: 'Demasiados intentos. Espera unos minutos.',
    OFFLINE: 'Sin conexión.',
    SESSION_INVALID: 'Vuelve a entrar en la app.',
    TOO_BIG: 'Este vídeo es demasiado grande y el móvil no puede comprimirlo. Recórtalo en la galería y vuelve a intentarlo.',
    TOO_LONG: 'Incluso comprimido, el vídeo pasa de 50 MB (≈4 minutos). Recórtalo en la galería y vuelve a intentarlo.',
    VIDEO_READ: 'No se pudo leer el vídeo.',
    LOCKED_ALBUM: 'El álbum está bloqueado.',
    MISSING: 'Falta parte del archivo en el servidor.',
    'permission-denied': 'Sin permiso.',
  })[e?.code] || e?.message || 'Error'
}

export const whoName = uid => getState().users?.find(u => u.id === uid)?.name || ''
