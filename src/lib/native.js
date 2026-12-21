// Puente con Android (Capacitor). En el navegador todo esto queda desactivado.
import { Capacitor } from '@capacitor/core'

export const NATIVE = Capacitor.isNativePlatform()

export async function initNative() {
  if (!NATIVE) return
  const { App } = await import('@capacitor/app')
  // Botón atrás de Android: cierra hojas / vuelve de pantalla; en la portada sale de la app
  App.addListener('backButton', ({ canGoBack }) => {
    const h = location.hash
    if (canGoBack && history.length > 1 && h && h !== '#/' && h !== '#/hoy') history.back()
    else if (h && h !== '#/' && h !== '#/hoy') location.hash = '#/hoy'
    else App.exitApp()
  })
}

// Leer en voz alta con el motor de voz del móvil (el WebView no trae speechSynthesis)
export async function nativeSpeak(text, lang, rate) {
  const { TextToSpeech } = await import('@capacitor-community/text-to-speech')
  await TextToSpeech.stop().catch(() => {})
  await TextToSpeech.speak({ text, lang, rate, pitch: 1, volume: 1, category: 'playback' })
}

// Dictado con el reconocimiento de voz de Google del móvil
export async function nativeListen(lang, onText, onEnd) {
  const { SpeechRecognition: R } = await import('@capacitor-community/speech-recognition')
  const { available } = await R.available()
  if (!available) throw new Error('Reconocimiento de voz no disponible')
  let perm = await R.checkPermissions()
  if (perm.speechRecognition !== 'granted') perm = await R.requestPermissions()
  if (perm.speechRecognition !== 'granted') throw new Error('Permiso de micrófono denegado')
  await R.removeAllListeners()
  await R.addListener('partialResults', d => d.matches?.[0] && onText(d.matches[0]))
  await R.addListener('listeningState', d => { if (d.status === 'stopped') { onEnd(); R.removeAllListeners() } })
  await R.start({ language: lang, maxResults: 1, partialResults: true, popup: false })
}

// ---------- guardar archivos del álbum en el móvil ----------
function b64(u8) {
  let s = ''
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000))
  return btoa(s)
}
async function writeChunked(path, blob, directory) {
  const { Filesystem } = await import('@capacitor/filesystem')
  const buf = new Uint8Array(await blob.arrayBuffer())
  const STEP = 3 * 1024 * 1024 // múltiplo de 3 para que el base64 se pueda concatenar
  await Filesystem.writeFile({ path, directory, recursive: true, data: b64(buf.subarray(0, STEP)) })
  for (let i = STEP; i < buf.length; i += STEP) await Filesystem.appendFile({ path, directory, data: b64(buf.subarray(i, i + STEP)) })
  return (await Filesystem.getUri({ path, directory })).uri
}

// Guarda en Documentos/Venezia a due (Android) o lo descarga (navegador)
export async function saveFile(blob, name) {
  if (!NATIVE) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = name
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    return 'Descargas'
  }
  const { Directory } = await import('@capacitor/filesystem')
  await writeChunked('Venezia a due/' + name, blob, Directory.Documents)
  return 'Documentos › Venezia a due'
}

// Abre el menú de compartir de Android (Guardar en Fotos, Drive, WhatsApp…)
export async function shareFile(blob, name) {
  if (!NATIVE) {
    const f = new File([blob], name, { type: blob.type })
    if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] })
    return saveFile(blob, name)
  }
  const { Directory, Filesystem } = await import('@capacitor/filesystem')
  const { Share } = await import('@capacitor/share')
  const uri = await writeChunked('share/' + name, blob, Directory.Cache)
  try { await Share.share({ files: [uri], dialogTitle: 'Guardar o compartir' }) }
  finally { setTimeout(() => Filesystem.deleteFile({ path: 'share/' + name, directory: Directory.Cache }).catch(() => {}), 60000) }
}
