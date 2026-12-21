// Compresión de fotos y vídeos en el propio móvil, antes de cifrar y subir.
// Fotos: WebP (≈40 % menos que JPEG). Al guardar se vuelven a JPEG normal.
// Vídeos: se recodifican a H.264 720p con WebCodecs (hasta 8–10 veces más pequeños).

export const PHOTO_MAX = 2048
export const PHOTO_Q = 0.8
const VIDEO_LONG = 1280
const VIDEO_BPS = 1_600_000
const AUDIO_BPS = 96_000

// Dibuja la imagen reducida y la codifica (WebP si el móvil sabe, si no JPEG)
export async function encodeImage(bitmap, max, q, type = 'image/webp') {
  const sc = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * sc), h = Math.round(bitmap.height * sc)
  const c = document.createElement('canvas'); c.width = w; c.height = h
  c.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  let blob = await new Promise(r => c.toBlob(r, type, q))
  if (!blob || blob.type !== type) blob = await new Promise(r => c.toBlob(r, 'image/jpeg', Math.min(0.9, q + 0.06)))
  return { u8: new Uint8Array(await blob.arrayBuffer()), w, h, mime: blob.type }
}

// "Descomprime" para guardar: lo que no sea JPEG/vídeo se convierte a JPEG de alta calidad
export async function toStandard(blob) {
  if (!blob.type.startsWith('image/') || blob.type === 'image/jpeg') return blob
  const bm = await createImageBitmap(blob)
  const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height
  c.getContext('2d').drawImage(bm, 0, 0)
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.95))
}

// Devuelve { blob, w, h, dur } con el vídeo recomprimido, o null si el móvil no puede
export async function compressVideo(file, onProgress = () => {}) {
  if (typeof VideoEncoder === 'undefined') return null
  const mb = await import('mediabunny')
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS })
  try {
    const vt = await input.getPrimaryVideoTrack()
    if (!vt) return null
    const dw = vt.displayWidth, dh = vt.displayHeight
    const sc = Math.min(1, VIDEO_LONG / Math.max(dw, dh))
    const w = Math.round(dw * sc / 2) * 2, h = Math.round(dh * sc / 2) * 2
    if (!(await mb.canEncodeVideo('avc', { width: w, height: h, bitrate: VIDEO_BPS }))) return null
    const aacOk = await mb.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: AUDIO_BPS }).catch(() => false)

    const target = new mb.BufferTarget()
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target })
    const conv = await mb.Conversion.init({
      input, output, showWarnings: false,
      video: { width: w, height: h, fit: 'contain', codec: 'avc', bitrate: VIDEO_BPS, forceTranscode: true, frameRate: 30 },
      audio: aacOk ? { codec: 'aac', bitrate: AUDIO_BPS, numberOfChannels: 2, forceTranscode: true } : { discard: true },
    })
    if (!conv.isValid) return null
    conv.onProgress = p => onProgress(p)
    await conv.execute()
    const dur = await input.computeDuration().catch(() => 0)
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), w, h, dur }
  } catch (e) {
    console.warn('compressVideo', e)
    return null
  } finally {
    input.dispose?.()
  }
}
