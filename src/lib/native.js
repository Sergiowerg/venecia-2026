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
