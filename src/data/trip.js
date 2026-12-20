// Datos del viaje que se cargan como "semilla" la primera vez.
// Aquí NO van datos personales (nombres, códigos de reserva, nº de billete):
// esos se importan desde la app (Ajustes, Importar datos privados) y viven
// solo en vuestra base de datos.

export const TRIP = {
  title: 'Venezia a due',
  start: '2026-12-23T06:00:00+01:00',
  end: '2026-12-26T23:59:00+01:00',
  days: ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'],
  center: [45.4371, 12.3326],
}

export const DAY_INFO = {
  '2026-12-23': { label: 'Mié 23', title: 'Llegada a Venecia', icon: 'plane' },
  '2026-12-24': { label: 'Jue 24', title: 'Islas · Nochebuena', icon: 'ship' },
  '2026-12-25': { label: 'Vie 25', title: 'Navidad en Venecia', icon: 'tree' },
  '2026-12-26': { label: 'Sáb 26', title: 'Góndola, Ducal y vuelta', icon: 'sailboat' },
}

const p = (id, day, time, title, extra = {}) => ({ id: 'seed-plan-' + id, kind: 'plan', data: { day, time, title, ...extra } })
const b = (id, data) => ({ id: 'seed-book-' + id, kind: 'booking', data })

export const SEED = [
  // ---------- 23 dic ----------
  p('23-01', '2026-12-23', '06:00', 'Salida de Jaén', { icon: 'car', notes: 'Salimos antes (antes 6:45) para ir con calma: tenemos el parking del aeropuerto reservado.' }),
  p('23-04', '2026-12-23', '15:00', 'Llegada a Piazzale Roma', { icon: 'map-pin', poi: 'piazzaleroma', notes: 'Opción para comer: Angolo del Gusto (Santa Croce, muy cerca). Desde aquí, a pie o en vaporetto al apartamento.' }),
  p('23-05', '2026-12-23', '15:45', 'Llegada al apartamento', { icon: 'house', poi: 'home' }),
  p('23-06', '2026-12-23', '16:30', 'Tiendas + mercadillo navideño de Campo Santo Stefano', { icon: 'tree', end: '18:30', poi: 'stefano', notes: 'De camino: Scala Contarini del Bovolo y La Fenice quedan al lado.' }),
  p('23-07', '2026-12-23', '18:45', 'Librería Acqua Alta', { icon: 'book', poi: 'acquaalta' }),
  p('23-08', '2026-12-23', '19:30', 'Comprar comida para el 24 y el 25 (importante)', { icon: 'cart', notes: 'El 25 casi todo cierra: comprar desayunos, comida y cena para Nochebuena y Navidad.' }),

  // ---------- 24 dic ----------
  p('24-01', '2026-12-24', '07:50', 'Salir del apartamento', { icon: 'footprints' }),
  p('24-02', '2026-12-24', '08:12', 'Vaporetto L.12 desde Fondamente Nove', { icon: 'ship', poi: 'fnove', notes: 'Validar el billete antes de subir.' }),
  p('24-03', '2026-12-24', '08:21', 'Llegada a Murano (1 h 15 min)', { icon: 'gem', poi: 'murano_faro', end: '09:39', notes: 'Ver guía de Murano. El Museo del Vetro abre a las 10:00: no da tiempo, mejor Fondamenta dei Vetrai, la Cometa de cristal y San Donato.' }),
  p('24-04', '2026-12-24', '09:39', 'Salida hacia Torcello', { icon: 'ship' }),
  p('24-05', '2026-12-24', '10:15', 'Llegada a Torcello (1 h)', { icon: 'church', poi: 'torcello_cat', end: '11:15', notes: 'Catedral de Santa Maria Assunta (mosaicos del Juicio Final) y Santa Fosca. ~10 min a pie desde el embarcadero.' }),
  p('24-06', '2026-12-24', '11:15', 'Salida hacia Burano', { icon: 'ship', notes: 'Trayecto corto (≈5 min).' }),
  p('24-07', '2026-12-24', '11:20', 'Llegada a Burano (≈3 h)', { icon: 'palette', poi: 'galuppi', end: '14:12' }),
  p('24-08', '2026-12-24', '13:00', 'Comer en Burano · Tipico J03', { icon: 'utensils', poi: 'tipico', notes: 'Via Giudecca 103, Burano. Bar familiar de fachada rosa con cicchetti y bocadillos. Horario 9:00–17:30.' }),
  p('24-09', '2026-12-24', '14:12', 'Salida de vuelta a Venecia', { icon: 'ship' }),
  p('24-10', '2026-12-24', '15:00', 'Llegada a Venecia', { icon: 'map-pin', poi: 'fnove' }),
  p('24-11', '2026-12-24', '20:30', 'Cena de Nochebuena en casa', { icon: 'wine', poi: 'home' }),

  // ---------- 25 dic ----------
  p('25-01', '2026-12-25', '10:00', 'Puentes y mercadillos', { icon: 'route', end: '13:30', notes: 'Rialto, Campo San Polo (pista de hielo y casetas), Frari y San Pantalon por fuera, Campo Santo Stefano.' }),
  p('25-02', '2026-12-25', '14:00', 'Comida de Navidad en casa', { icon: 'utensils', poi: 'home' }),
  p('25-04', '2026-12-25', '17:30', 'Paseo nocturno: luces de Navidad de San Marco y Rialto', { icon: 'sparkles', poi: 'albero' }),
  p('25-05', '2026-12-25', '20:30', 'Cena en casa', { icon: 'house', poi: 'home' }),

  // ---------- 26 dic ----------
  p('26-01', '2026-12-26', '09:30', 'Check-out del apartamento', { icon: 'luggage', end: '10:00', poi: 'home', notes: 'Preguntar si podemos dejar las maletas (consigna) hasta la tarde.' }),
  p('26-04', '2026-12-26', '14:15', 'Comer fuera', { icon: 'pizza', notes: 'Antes del bus: Angolo del Gusto, cerca de Piazzale Roma.' }),

  // ---------- Reservas ----------
  b('parking', { type: 'parking', title: 'Llegada al aeropuerto · parking reservado', date: '2026-12-23', time: '08:00', end: '08:30', status: 'confirmed', notes: 'Dejar el coche en el parking reservado (añadir empresa y código). Luego facturar / control con margen: líquidos ≤100 ml en bolsa transparente.' }),
  b('flight-out', { type: 'flight', title: 'Vuelo de ida a Treviso (TSF)', date: '2026-12-23', time: '10:45', end: '13:25', place: 'Aeropuerto de Treviso', poi: 'tsf', status: 'confirmed', notes: 'Añadir aerolínea, nº de vuelo y localizador.' }),
  b('bus-out', { type: 'bus', title: 'Bus ATVO · Aeropuerto Treviso – Piazzale Roma', date: '2026-12-23', time: '14:00', end: '15:10', place: 'Parada ATVO frente a la terminal', poi: 'tsf', status: 'confirmed', price: '14 € × 2', people: 2, notes: 'Billete válido todo el 23/12 para un viaje. Salidas que nos valen: 14:00 o 14:15 (~70 min). En Treviso: salir por la izquierda y cruzar la pasarela peatonal hasta las paradas. Máx. 1 maleta (30 kg) + 1 de mano por persona.' }),
  b('apartment', { type: 'stay', title: 'Apartamento en Venecia', date: '2026-12-23', time: '15:45', end: '', place: 'Apartamento', poi: 'home', status: 'confirmed', notes: 'Check-in 23/12 ≈15:45 · Check-out 26/12 9:30–10:00. Añadir dirección, contacto y código de la puerta (solo en la app, nunca en GitHub). Mantén pulsado en el mapa para marcar la casa.' }),
  b('conchiglia', { type: 'food', title: 'Ristorante alla Conchiglia', date: '2026-12-23', time: '20:30', end: '21:00', place: 'Castello 4990, Venezia', poi: 'conchiglia', status: 'confirmed', people: 2, notes: 'Reserva para 2 confirmada (Google). Llegar puntuales.' }),
  b('basilica', { type: 'museum', title: 'Basílica de San Marcos', date: '2026-12-24', time: '16:00', end: '16:30', place: 'Piazza San Marco', poi: 'basilica', status: 'confirmed', price: '5 € × 2 (estudiantes <26)', people: 2, notes: 'Se puede llegar hasta 15 min antes o después. Hombros y rodillas cubiertos. Mochilas máx. 40×30×20 cm, sin trolleys. No incluye Pala d’Oro, Museo ni Loggia. Llevar las entradas (PDF) en el móvil.' }),
  b('campanile', { type: 'museum', title: 'Campanile de San Marcos', date: '2026-12-25', time: '16:00', end: '16:30', place: 'Piazza San Marco', poi: 'campanile', status: 'confirmed', price: '7,50 € × 2 (estudiantes <26)', people: 2, notes: 'Puntualidad: solo ±5 min. Subida y bajada solo en ascensor (≈45 s). Visita recomendada 30–40 min. Mochilas máx. 40×30×20 cm.' }),
  b('gondola', { type: 'boat', title: 'Paseo en góndola', date: '2026-12-26', time: '10:30', end: '11:00', place: '', status: 'pending', notes: 'Añadir punto de encuentro y datos de la reserva.' }),
  b('ducale', { type: 'museum', title: 'Palacio Ducal (entrada reservada)', date: '2026-12-26', time: '12:00', end: '14:00', place: 'Piazzetta San Marco', poi: 'ducale', status: 'confirmed', people: 2, notes: 'Reserva en GetYourGuide · 2 estudiantes (con identificación): llevar carnet de estudiante. Ver hora exacta de entrada en la app de GetYourGuide.' }),
  b('bus-back', { type: 'bus', title: 'Bus ATVO · Piazzale Roma – Aeropuerto Treviso', date: '2026-12-26', time: '', place: 'Parada ATVO de Piazzale Roma (junto al tranvía y el quiosco)', poi: 'piazzaleroma', status: 'confirmed', price: '14 € × 2', people: 2, notes: 'Billete válido todo el 26/12. Elegir la salida según la hora del vuelo (trayecto ≈70 min; llegar al aeropuerto ~2 h antes).' }),
  b('flight-back', { type: 'flight', title: 'Vuelo de vuelta · Treviso – casa', date: '2026-12-26', time: '', place: 'Aeropuerto de Treviso', poi: 'tsf', status: 'pending', notes: 'Añadir hora, nº de vuelo y localizador.' }),
]
