// Guía de Murano, Torcello y Burano para el 24 de diciembre.
export const ISLANDS = [
  {
    id: 'murano', name: 'Murano', icon: 'gem', time: '08:21 – 09:39 · 1 h 15 min',
    grad: 'linear-gradient(135deg,#1e6fff 0%,#7b3cff 55%,#ff5dbb 100%)',
    intro: 'La isla del cristal. Desde 1291 los hornos de vidrio se trasladaron aquí desde Venecia por el riesgo de incendio, y aquí siguen los maestros vidrieros.',
    route: 'Bajad en Murano Faro | Fondamenta dei Vetrai | San Pietro Martire | Campo Santo Stefano (la cometa) | Ponte Lungo | San Donato | vaporetto a Torcello.',
    must: [
      { poi: 'murano_faro', name: 'El faro', text: 'Bajáis justo al lado. Buena foto con la laguna a primera hora.' },
      { poi: 'vetrai', name: 'Fondamenta dei Vetrai', text: 'El canal de los hornos y tiendas. Algunos hornos hacen demostraciones desde las 9:00–9:30.' },
      { poi: 'pietro', name: 'San Pietro Martire', text: 'Iglesia con retablos de Giovanni Bellini, en la misma Fondamenta.' },
      { poi: 'cometa', name: 'La cometa de cristal', text: 'Estrella cometa gigante de cristal en Campo Santo Stefano, junto a la torre del reloj. Muy navideña.' },
      { poi: 'donato', name: 'Santi Maria e Donato', text: 'Basílica del s. XII con suelo de mosaico de 1141; detrás del altar cuelgan los supuestos “huesos del dragón” que mató San Donato.' },
      { poi: 'museo_vetro', name: 'Museo del Vetro', text: 'Abre a las 10:00: con nuestro horario no da tiempo. Solo si cambiáis el plan.' },
    ],
    tips: [
      'Para cristal auténtico buscad la marca “Vetro Artistico® Murano” con certificado; en muchas tiendas hay importaciones.',
      'A esa hora habrá poca gente: es el mejor momento para fotos del canal.',
      'Si os gusta una pieza, compradla aquí: en Venecia es más cara.',
    ],
  },
  {
    id: 'torcello', name: 'Torcello', icon: 'church', time: '10:15 – 11:15 · 1 h',
    grad: 'linear-gradient(135deg,#0f7a5a 0%,#3fd3b5 60%,#d8f7a1 100%)',
    intro: 'El primer asentamiento de la laguna: llegó a tener miles de habitantes y hoy vive casi nadie. Silencio, campo y la iglesia más antigua de la zona.',
    route: 'Del embarcadero, ~10 min por el sendero del canal (pasando el Ponte del Diavolo) hasta la catedral y Santa Fosca.',
    must: [
      { poi: 'torcello_cat', name: 'Catedral de Santa Maria Assunta', text: 'Fundada en el 639. Mosaicos bizantinos de los ss. XI–XII: el enorme Juicio Final y la Virgen sobre fondo de oro en el ábside. Horario de invierno ≈10:00–17:00 (el 25 cierra).' },
      { poi: 'torcello_cat', name: 'Santa Fosca', text: 'Pequeña iglesia de planta de cruz griega con pórtico, pegada a la catedral.' },
      { poi: 'attila', name: 'Trono de Atila', text: 'Silla de piedra en el prado. La leyenda dice que se sentó Atila (casi seguro que no).' },
      { poi: 'diavolo', name: 'Ponte del Diavolo', text: 'Puente sin barandilla, de los pocos así que quedan.' },
    ],
    tips: [
      'La catedral se paga (entrada aparte del campanario y museo). Llevad algo de efectivo.',
      'Hay poco o nada abierto para comer: comeréis en Burano.',
    ],
  },
  {
    id: 'burano', name: 'Burano', icon: 'palette', time: '11:20 – 14:12 · ≈3 h',
    grad: 'linear-gradient(135deg,#ff5d73 0%,#ffb547 50%,#3fd3b5 100%)',
    intro: 'Las casas de colores (se dice que para que los pescadores encontraran la suya entre la niebla; hoy los colores los autoriza el ayuntamiento) y la tradición del encaje.',
    route: 'Via Baldassarre Galuppi (calle principal) | Piazza Galuppi (Museo del Merletto y San Martino) | Casa de Bepi Suà | comer en Tipico J03 | puente de madera a Mazzorbo si sobra tiempo.',
    must: [
      { poi: 'galuppi', name: 'Via y Piazza Galuppi', text: 'Corazón de la isla: tiendas de encaje, pastelerías y restaurantes.' },
      { poi: 'merletto', name: 'Museo del Merletto', text: 'El encaje de Burano. 10:00–16:00 (último acceso 15:30), cerrado lunes: el 24 (jueves) abre.' },
      { poi: 'martino', name: 'San Martino', text: 'Mirad su campanario: está claramente inclinado. La mejor vista, desde el puente del rio de la Giudecca.' },
      { poi: 'bepi', name: 'Casa de Bepi Suà', text: 'La casa más colorida y geométrica de Burano. Foto obligatoria.' },
      { poi: 'tipico', name: 'Comer · Tipico J03', text: 'A las 13:00. Via Giudecca 103: cicchetti, arancini y bocadillos, junto al canal.' },
      { poi: 'mazzorbo', name: 'Mazzorbo', text: 'Cruzando el puente de madera: viñedo amurallado de Venissa y vistas tranquilas.' },
    ],
    tips: [
      'Probad los “bussolài” o “esse” buranelli: galletas de mantequilla típicas de la isla.',
      'Plato típico: risotto de gò (pescado de la laguna).',
      'El encaje hecho a mano es caro; si es muy barato, probablemente sea industrial.',
    ],
  },
]
