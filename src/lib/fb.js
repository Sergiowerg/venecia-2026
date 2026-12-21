// Firebase (Auth + Firestore), cargado bajo demanda para que la app arranque rápido.
// La configuración llega por variables VITE_FIREBASE_* (nunca se sube al repositorio).
const CFG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}
export const FB_ENABLED = !!(CFG.apiKey && CFG.projectId && CFG.appId)

let ready
export function fb() {
  if (!ready) ready = (async () => {
    const [{ initializeApp }, A, F] = await Promise.all([
      import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
    ])
    const app = initializeApp(CFG)
    const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] })
    const db = F.initializeFirestore(app, { ignoreUndefinedProperties: true })
    // Solo para pruebas locales con el emulador de Firebase (nunca en la app publicada)
    if (import.meta.env.DEV && import.meta.env.VITE_FB_EMULATOR === '1') {
      A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
      F.connectFirestoreEmulator(db, '127.0.0.1', 8080)
    }
    return { A, F, auth, db }
  })()
  return ready
}

// El PIN es corto; Firebase pide 6+ caracteres. Se mezcla con el identificador de la cuenta.
export const pinPassword = (pin, login) => `vad26:${pin}:${login.split('@')[0]}`
