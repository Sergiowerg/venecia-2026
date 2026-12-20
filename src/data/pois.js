// Puntos de interés con coordenadas reales (OpenStreetMap / Nominatim).
// Fechas navideñas 2026: guías locales y Comune di Venezia; conviene confirmarlas en veneziaunica.it.

export const CATS = {
  navidad: { label: 'Navidad', emoji: '🎄', color: '#ff5d73' },
  visita: { label: 'Visitar', emoji: '🏛️', color: '#7aa2ff' },
  comer: { label: 'Comer y tomar algo', emoji: '☕', color: '#ffb547' },
  compras: { label: 'Compras', emoji: '🛍️', color: '#c98bff' },
  islas: { label: 'Murano · Torcello · Burano', emoji: '🏝️', color: '#3fd3b5' },
  transporte: { label: 'Transporte', emoji: '⛴️', color: '#9fb1d1' },
}

export const POIS = [
  // ---------------- Navidad ----------------
  { id: 'albero', cat: 'navidad', emoji: '🎄', name: 'Árbol de Navidad de San Marco', ll: [45.43375, 12.33975], desc: 'Gran árbol (≈15 m) en la Piazzetta San Marco, iluminado desde el 20 de noviembre. Luces por toda el área marciana.', when: 'Siempre visible · mejor de noche' },
  { id: 'stefano', cat: 'navidad', emoji: '🎁', name: 'Mercadillo navideño · Campo Santo Stefano', ll: [45.43309, 12.33042], desc: 'Pueblo navideño con unas 30 casetas de madera: cristal de Murano, encaje, máscaras, adornos y dulces típicos.', when: 'Hasta el 26 dic (según guías locales; no figura en el programa oficial del Comune: confirmadlo allí)' },
  { id: 'sanpolo', cat: 'navidad', emoji: '⛸️', name: 'Pista de hielo · Campo San Polo', ll: [45.43757, 12.33012], desc: 'Pista de patinaje de hielo real y casetas con música en el campo más grande después de San Marco. Turnos de ~1 h 30; guantes obligatorios.', when: '28 nov 2026 – 9 feb 2027' },
  { id: 'rialto_luces', cat: 'navidad', emoji: '✨', name: 'Luces del Puente de Rialto', ll: [45.4382, 12.33569], desc: 'Luminarias LED en Rialto y a lo largo del Gran Canal.', when: 'Hasta el 7 ene' },
  { id: 'cometa', cat: 'navidad', emoji: '🌠', name: 'Cometa de cristal de Murano', ll: [45.45516, 12.35312], desc: 'Escultura de cristal con forma de estrella cometa en Campo Santo Stefano de Murano, junto a la torre del reloj. Foto obligatoria el 24.', when: 'Al aire libre' },
  { id: 'ferretto', cat: 'navidad', emoji: '🎠', name: 'Mestre · Piazza Ferretto (mercadillo + pista)', ll: [45.4938, 12.24122], desc: 'Mercadillo navideño, árbol y pista de hielo en el centro de Mestre (tierra firme, 10 min en tranvía/bus desde Piazzale Roma).', when: 'Mercadillo hasta 28 dic · pista hasta 9 feb' },
  { id: 'lido', cat: 'navidad', emoji: '🎡', name: 'Lido · “Isola del Natale”', ll: [45.41703, 12.36854], desc: 'Espectáculos, atracciones y paseo navideño por el Gran Viale del Lido.', when: 'Diciembre' },

  // ---------------- Visitar (vuestra lista) ----------------
  { id: 'basilica', cat: 'visita', emoji: '⛪', name: 'Basílica de San Marcos', ll: [45.43455, 12.33982], desc: 'Mosaicos dorados bizantinos. Tenemos entrada el 24 a las 16:00.', booking: 'seed-book-basilica' },
  { id: 'campanile', cat: 'visita', emoji: '🔔', name: 'Campanile de San Marcos', ll: [45.43404, 12.33904], desc: '98,6 m. Vistas de toda la laguna. Entrada el 25 a las 16:00 (al atardecer).', booking: 'seed-book-campanile' },
  { id: 'ducale', cat: 'visita', emoji: '🏰', name: 'Palacio Ducal', ll: [45.43421, 12.34059], desc: 'Sede del Dogo: Sala del Maggior Consiglio, prisiones y Puente de los Suspiros desde dentro. Entrada el 26.', booking: 'seed-book-ducale' },
  { id: 'bovolo', cat: 'visita', emoji: '🌀', name: 'Scala Contarini del Bovolo', ll: [45.43481, 12.33455], desc: 'Escalera de caracol gótico-renacentista escondida en un patio. Muy cerca de Campo Manin.' },
  { id: 'fenice', cat: 'visita', emoji: '🎭', name: 'Teatro La Fenice', ll: [45.43371, 12.33386], desc: 'La ópera de Venecia, reconstruida dos veces tras incendios. Se puede visitar con audioguía (ver horarios, depende de los ensayos).' },
  { id: 'pantalon', cat: 'visita', emoji: '🖼️', name: 'Iglesia de San Pantalon', ll: [45.43571, 12.32473], desc: 'Fachada sin terminar y, dentro, uno de los techos pintados sobre lienzo más grandes del mundo (Fumiani).' },
  { id: 'zaccaria', cat: 'visita', emoji: '⛪', name: 'Iglesia de San Zaccaria', ll: [45.43471, 12.34357], desc: 'Retablo de Giovanni Bellini y cripta que se inunda con la marea. A 2 min de San Marcos.' },
  { id: 'frari', cat: 'visita', emoji: '⛪', name: 'Santa Maria Gloriosa dei Frari', ll: [45.43687, 12.32623], desc: 'Gran iglesia gótica con la “Asunción” de Tiziano y su tumba.' },
  { id: 'acquaalta', cat: 'visita', emoji: '📚', name: 'Librería Acqua Alta', ll: [45.43806, 12.34227], desc: 'Libros en bañeras y una góndola; escalera hecha de libros para mirar el canal. Calle Longa Santa Maria Formosa 5176/b.' },
  { id: 'grimani', cat: 'visita', emoji: '🏛️', name: 'Palazzo Grimani', ll: [45.43704, 12.34242], desc: 'Palacio renacentista con la Tribuna de esculturas clásicas. Al lado de la Librería Acqua Alta.' },
  { id: 'rialto', cat: 'visita', emoji: '🌉', name: 'Puente de Rialto', ll: [45.4382, 12.33569], desc: 'El puente más antiguo del Gran Canal (piedra, 1591).' },
  { id: 'sospiri', cat: 'visita', emoji: '💞', name: 'Puente de los Suspiros', ll: [45.43406, 12.34086], desc: 'Mejor foto desde el Ponte della Paglia, en la Riva degli Schiavoni.' },
  { id: 'accademia', cat: 'visita', emoji: '🌅', name: 'Puente de la Academia', ll: [45.43145, 12.32876], desc: 'La vista clásica del Gran Canal con la Salute al fondo. Ideal al atardecer.' },
  { id: 'salute', cat: 'visita', emoji: '⛪', name: 'Santa Maria della Salute', ll: [45.43057, 12.33473], desc: 'Basílica barroca en la boca del Gran Canal.' },

  // ---------------- Comer y tomar algo ----------------
  { id: 'florian', cat: 'comer', emoji: '☕', name: 'Caffè Florian', ll: [45.4336, 12.33828], desc: 'El café más antiguo de Italia (1720), bajo las Procuratie de San Marco. Caro pero mítico: chocolate caliente.' },
  { id: 'tremercanti', cat: 'comer', emoji: '🍰', name: 'I Tre Mercanti (tiramisú)', ll: [45.43631, 12.33938], desc: 'Tiramisú famoso en varios sabores. Castello 5364, Calle al Ponte de la Guerra.', link: 'https://maps.app.goo.gl/p181b2Qpy5sSpDK49' },
  { id: 'gallonetto', cat: 'comer', emoji: '🍨', name: 'Gelateria Gallonetto', ll: [45.43723, 12.33932], desc: 'Pequeña heladería artesanal de Castello (antes La Boutique del Gelato). Prueba el pistacho.' },
  { id: 'conchiglia', cat: 'comer', emoji: '🍕', name: 'Ristorante alla Conchiglia', ll: [45.4372, 12.3453], desc: 'Castello 4990 (Fondamenta San Lorenzo). Cena reservada el 23 a las 20:30.', booking: 'seed-book-conchiglia' },
  { id: 'angolo', cat: 'comer', emoji: '🥪', name: 'Angolo del Gusto', ll: [45.4378, 12.3205], desc: 'Comida rápida y económica en Santa Croce, junto a Piazzale Roma (posición aproximada: confirmar en Google Maps).' },
  { id: 'tipico', cat: 'comer', emoji: '🍝', name: 'Tipico J03 (Burano)', ll: [45.48358, 12.41717], desc: 'Via Giudecca 103, Burano. Bar familiar con terraza al canal: cicchetti, arancini, bocadillos. 9:00–17:30.' },

  // ---------------- Compras ----------------
  { id: 'spadaria', cat: 'compras', emoji: '🧲', name: 'Calle Spadaria · souvenirs baratos', ll: [45.43535, 12.33894], desc: 'Callejón junto a San Marco con souvenirs a buen precio.' },
  { id: 'canonica', cat: 'compras', emoji: '👜', name: 'Pelletteria · Calle de la Canonica', ll: [45.43515, 12.34006], desc: 'Bolsos de piel, junto a la plaza de San Marcos (detrás de la Basílica).' },
  { id: 'stamperia', cat: 'compras', emoji: '🖨️', name: 'Stamperia (grabados)', ll: [45.4346, 12.3372], desc: 'Grabados y papel veneciano como recuerdo. Abrid el enlace para la ubicación exacta.', link: 'https://share.google/IiCKpNRJynSgNUym1', approx: true },
  { id: 'rialto97', cat: 'compras', emoji: '🛍️', name: 'Rialto 97', ll: [45.4379, 12.3361], desc: 'De vuestra lista (zona Rialto).', approx: true },

  // ---------------- Islas ----------------
  { id: 'murano_faro', cat: 'islas', emoji: '🗼', name: 'Murano · Faro', ll: [45.4528, 12.3546], desc: 'Primera parada del 24 (llegada 8:21).' },
  { id: 'vetrai', cat: 'islas', emoji: '🔥', name: 'Murano · Fondamenta dei Vetrai', ll: [45.4525, 12.35065], desc: 'El paseo de los hornos y tiendas de cristal.' },
  { id: 'pietro', cat: 'islas', emoji: '⛪', name: 'Murano · San Pietro Martire', ll: [45.45506, 12.35261], desc: 'Obras de Giovanni Bellini.' },
  { id: 'donato', cat: 'islas', emoji: '🐉', name: 'Murano · Santi Maria e Donato', ll: [45.45749, 12.35718], desc: 'Suelo de mosaico de 1141 y los “huesos del dragón”.' },
  { id: 'museo_vetro', cat: 'islas', emoji: '🏺', name: 'Murano · Museo del Vetro', ll: [45.45662, 12.35689], desc: 'Abre a las 10:00 (no encaja el 24).' },
  { id: 'torcello_cat', cat: 'islas', emoji: '⛪', name: 'Torcello · Catedral Santa Maria Assunta', ll: [45.49795, 12.41805], desc: 'Fundada en el 639. Mosaicos del Juicio Final y la Virgen sobre oro.' },
  { id: 'attila', cat: 'islas', emoji: '🪑', name: 'Torcello · Trono de Atila', ll: [45.49839, 12.41839], desc: 'Silla de piedra junto a la catedral.' },
  { id: 'diavolo', cat: 'islas', emoji: '😈', name: 'Torcello · Ponte del Diavolo', ll: [45.49727, 12.41672], desc: 'Puente sin pretil, de los últimos así en la laguna.' },
  { id: 'galuppi', cat: 'islas', emoji: '🎨', name: 'Burano · Piazza Galuppi', ll: [45.48462, 12.41876], desc: 'Plaza principal de Burano.' },
  { id: 'merletto', cat: 'islas', emoji: '🧵', name: 'Burano · Museo del Merletto', ll: [45.48473, 12.41872], desc: 'Museo del encaje. 10:00–16:00, cerrado lunes.' },
  { id: 'martino', cat: 'islas', emoji: '🗼', name: 'Burano · San Martino (campanario inclinado)', ll: [45.48418, 12.41881], desc: 'Su campanario está visiblemente inclinado.' },
  { id: 'bepi', cat: 'islas', emoji: '🟥', name: 'Burano · Casa de Bepi Suà', ll: [45.48574, 12.41817], desc: 'La casa más colorida de la isla, con dibujos geométricos.' },
  { id: 'mazzorbo', cat: 'islas', emoji: '🍇', name: 'Mazzorbo · viñedo Venissa', ll: [45.48852, 12.41096], desc: 'Cruzando el puente de madera desde Burano: viñedo amurallado de uva Dorona.' },

  // ---------------- Transporte ----------------
  { id: 'piazzaleroma', cat: 'transporte', emoji: '🚌', name: 'Piazzale Roma · bus ATVO', ll: [45.43801, 12.31885], desc: 'Parada ATVO junto a las vías del tranvía y el quiosco.' },
  { id: 'fnove', cat: 'transporte', emoji: '⛴️', name: 'Fondamente Nove · vaporetto L.12', ll: [45.4415, 12.34328], desc: 'Salida hacia Murano, Torcello y Burano.' },
  { id: 'tsf', cat: 'transporte', emoji: '✈️', name: 'Aeropuerto de Treviso (TSF)', ll: [45.64909, 12.19668], desc: 'Bus ATVO a Piazzale Roma ≈70 min.' },
]

export const poiById = Object.fromEntries(POIS.map(p => [p.id, p]))
