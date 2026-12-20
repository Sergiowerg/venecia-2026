// Tiempo (Open-Meteo, sin clave) + marea estimada (Open-Meteo Marine).
const LAT = 45.4371, LON = 12.3326
const CACHE = 'vad:wx'

// Nivel de marea en Venecia se mide sobre el cero de Punta della Salute (ZMPS).
// El nivel medio del mar actual está ~30 cm por encima de ese cero.
export const ZMPS_OFFSET = 30

export const WMO = {
  0: ['Despejado', 'sun'], 1: ['Casi despejado', 'cloud-sun'], 2: ['Nubes y claros', 'cloud-sun'], 3: ['Nublado', 'cloud'],
  45: ['Niebla', 'cloud-fog'], 48: ['Niebla helada', 'cloud-fog'],
  51: ['Llovizna débil', 'cloud-drizzle'], 53: ['Llovizna', 'cloud-drizzle'], 55: ['Llovizna intensa', 'cloud-rain'],
  56: ['Llovizna helada', 'cloud-rain'], 57: ['Llovizna helada', 'cloud-rain'],
  61: ['Lluvia débil', 'cloud-rain'], 63: ['Lluvia', 'cloud-rain'], 65: ['Lluvia fuerte', 'cloud-rain'],
  66: ['Lluvia helada', 'cloud-rain'], 67: ['Lluvia helada', 'cloud-rain'],
  71: ['Nieve débil', 'cloud-snow'], 73: ['Nieve', 'cloud-snow'], 75: ['Nieve fuerte', 'snowflake'], 77: ['Granizo fino', 'cloud-snow'],
  80: ['Chubascos', 'cloud-drizzle'], 81: ['Chubascos', 'cloud-rain'], 82: ['Chubascos fuertes', 'cloud-lightning'],
  85: ['Chubascos de nieve', 'cloud-snow'], 86: ['Chubascos de nieve', 'snowflake'],
  95: ['Tormenta', 'cloud-lightning'], 96: ['Tormenta con granizo', 'cloud-lightning'], 99: ['Tormenta con granizo', 'cloud-lightning'],
}
export const wmo = c => WMO[c] || ['—', 'thermometer']

export function cachedWeather() {
  try { return JSON.parse(localStorage.getItem(CACHE)) } catch { return null }
}

export async function fetchWeather() {
  const f = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
    latitude: LAT, longitude: LON, timezone: 'Europe/Rome', forecast_days: 16,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,is_day',
    hourly: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_min,apparent_temperature_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset',
  })
  const m = 'https://marine-api.open-meteo.com/v1/marine?' + new URLSearchParams({
    latitude: 45.42, longitude: 12.34, timezone: 'Europe/Rome', forecast_days: 8, hourly: 'sea_level_height_msl',
  })
  const [wx, mar] = await Promise.all([
    fetch(f).then(r => r.json()),
    fetch(m).then(r => r.json()).catch(() => null),
  ])
  if (wx.error) throw new Error(wx.reason)
  const data = { at: Date.now(), wx, tide: mar && !mar.error ? mar.hourly : null }
  try { localStorage.setItem(CACHE, JSON.stringify(data)) } catch {}
  return data
}

// Resumen por día (YYYY-MM-DD)
export function daySummary(data, day) {
  if (!data?.wx?.daily) return null
  const d = data.wx.daily
  const i = d.time.indexOf(day)
  if (i < 0) return null
  const hrs = data.wx.hourly.time.map((t, k) => [t, k]).filter(([t]) => t.startsWith(day)).map(([, k]) => k)
  const hum = hrs.length ? Math.round(hrs.reduce((a, k) => a + data.wx.hourly.relative_humidity_2m[k], 0) / hrs.length) : null
  const tides = tideDay(data, day)
  return {
    day, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
    feelMin: d.apparent_temperature_min[i], feelMax: d.apparent_temperature_max[i],
    rain: d.precipitation_sum[i], rainProb: d.precipitation_probability_max[i], wind: d.wind_speed_10m_max[i],
    sunrise: d.sunrise[i]?.slice(11), sunset: d.sunset[i]?.slice(11), hum, tides,
    tideMax: tides.length ? Math.max(...tides.map(t => t.cm)) : null,
  }
}

// Picos de marea (máximos y mínimos locales) de un día, en cm sobre ZMPS
export function tideDay(data, day) {
  const h = data?.tide
  if (!h?.time) return []
  const pts = h.time.map((t, i) => ({ t, cm: h.sea_level_height_msl[i] == null ? null : Math.round(h.sea_level_height_msl[i] * 100 + ZMPS_OFFSET) }))
  const out = []
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1].cm, b = pts[i].cm, c = pts[i + 1].cm
    if (a == null || b == null || c == null || !pts[i].t.startsWith(day)) continue
    if (b >= a && b > c) out.push({ ...pts[i], type: 'max', time: pts[i].t.slice(11) })
    else if (b <= a && b < c) out.push({ ...pts[i], type: 'min', time: pts[i].t.slice(11) })
  }
  return out
}

export function tideSeries(data, day) {
  const h = data?.tide
  if (!h?.time) return []
  return h.time.map((t, i) => ({ t, cm: h.sea_level_height_msl[i] == null ? null : Math.round(h.sea_level_height_msl[i] * 100 + ZMPS_OFFSET) })).filter(p => p.t.startsWith(day) && p.cm != null)
}

export function tideLevel(cm) {
  if (cm == null) return { label: 'Sin datos', tone: 'muted', text: '' }
  if (cm < 80) return { label: 'Normal', tone: 'ok', text: 'Sin problemas para caminar.' }
  if (cm < 110) return { label: 'Sostenida', tone: 'warn', text: 'Puede encharcarse lo más bajo de San Marco en el pico.' }
  if (cm < 140) return { label: 'Acqua alta', tone: 'bad', text: 'Zonas bajas inundadas: pasarelas en San Marco. Si se pronostica ≥110 cm suelen subir las barreras del MOSE.' }
  return { label: 'Excepcional', tone: 'bad', text: 'Gran parte de la ciudad inundada. Seguid los avisos oficiales.' }
}

// Recomendación de ropa a partir del resumen del día
export function outfit(s) {
  if (!s) return []
  const out = []
  const f = Math.min(s.feelMin ?? s.min, s.min)
  if (f <= 1) out.push(['shirt', 'Abrigo gordo + camiseta térmica', 'Sensación de hasta ' + Math.round(f) + ' °C: capas, gorro, guantes y bufanda.'])
  else if (f <= 6) out.push(['shirt', 'Abrigo + jersey', 'Mañanas y noches frías (' + Math.round(f) + ' °C). Bufanda y guantes.'])
  else if (f <= 11) out.push(['shirt', 'Chaqueta abrigada + jersey', 'Fresco todo el día.'])
  else out.push(['shirt', 'Chaqueta ligera', 'Temperatura suave.'])
  if (s.rainProb >= 50 || s.rain >= 2) out.push(['umbrella', 'Paraguas y calzado impermeable', `${s.rainProb ?? 0}% de probabilidad · ${s.rain?.toFixed(1) ?? 0} mm.`])
  else if (s.rainProb >= 25) out.push(['umbrella', 'Paraguas plegable en la mochila', `${s.rainProb}% de probabilidad de lluvia.`])
  if (s.wind >= 28) out.push(['wind', 'Cortavientos o capucha', `Rachas de viento hasta ${Math.round(s.wind)} km/h en la laguna: los paraguas sufren.`])
  if (s.hum >= 85) out.push(['droplets', 'Humedad alta', `${s.hum}% de humedad: el frío se nota más. Capas transpirables; posible niebla en la laguna.`])
  if (s.tideMax >= 110) out.push(['footprints', 'Botas de agua o cubrebotas', `Marea prevista ~${s.tideMax} cm. En las tiendas venden cubrebotas desechables.`])
  else if (s.tideMax >= 90) out.push(['footprints', 'Calzado que no cale', `Marea ~${s.tideMax} cm: lo más bajo de San Marco puede mojarse en el pico.`])
  out.push(['footprints', 'Calzado cómodo', 'Venecia se recorre a pie: más de 400 puentes con escalones.'])
  return out
}
