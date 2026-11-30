
window.EVENTO = {
  slug: "rasca-salinera",
  nombre: "La Rasca Salinera",
  tagline: "Una farra pa' borrar cassete!",
  pulep: "HYW650",
  edadMinima: 18,

  
  fecha: "2026-12-05T17:00:00-05:00",
  fechaTexto: "Sábado 5 de diciembre de 2026",
  fechaCorta: "Sáb. 5 dic.",                              

  lugar: {
    nombre: "Gran Pabellón La Fraguita",
    ciudad: "Zipaquirá, Cundinamarca",
    ciudadCorta: "Zipaquirá",
    direccion: "Km 1 vía Zipaquirá",                     
    detalle: "Junto al parqueadero del frigorífico",
    lat: 5.009707, lng: -74.000205                      
  },

  
  horarios: [
    { etiqueta: "Abren las puertas", hora: "5:00 p. m." },
    { etiqueta: "Jhonny Rivera", hora: "9:00 p. m." },
    { etiqueta: "Jhon Alex Castaño", hora: "1:30 a 3:00 a. m." },
    { etiqueta: "Cierre", hora: "3:00 a. m." }
  ],
  notas: [
    "Parqueadero del evento: $40.000 por toda la noche.",
    "Llegue temprano: en Platino el puesto se coge llegando."
  ],

  
  mapa: { tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", atribucion: "© OpenStreetMap", subdominios: "abc" },

  
  municipios: [
    { id: "zipaquira",  nombre: "Zipaquirá",  lat: 5.0225, lng: -74.0046, zoom: 14, sede: true, puntoSinDireccion: "el local de los hermanos Verdugo" },
    { id: "cajica",     nombre: "Cajicá",     lat: 4.9186, lng: -74.0278, zoom: 14, combo: true },
    { id: "chia",       nombre: "Chía",       lat: 4.8614, lng: -74.0586, zoom: 14, combo: true },
    { id: "sopo",       nombre: "Sopó",       lat: 4.9064, lng: -73.9411, zoom: 14 },
    { id: "tocancipa",  nombre: "Tocancipá",  lat: 4.9658, lng: -73.9136, zoom: 14 },
    { id: "gachancipa", nombre: "Gachancipá", lat: 4.9908, lng: -73.8736, zoom: 14 },
    { id: "cogua",      nombre: "Cogua",      lat: 5.0617, lng: -73.9788, zoom: 14 },
    { id: "nemocon",    nombre: "Nemocón",    lat: 5.0678, lng: -73.8786, zoom: 14 },
    { id: "tabio",      nombre: "Tabio",      lat: 4.9157, lng: -74.0975, zoom: 14 },
    { id: "tenjo",      nombre: "Tenjo",      lat: 4.8717, lng: -74.1442, zoom: 14 },
    { id: "cota",       nombre: "Cota",       lat: 4.8106, lng: -74.0975, zoom: 14 }
  ],

  whatsapp: { numero: "573222045398", visible: "322 204 5398" },

  
  cuenta: { respaldoCambioEtapa: "2026-12-02T00:00:00-05:00" },

  
  localidades: [
    { id: "rey",     grupo: "palco",   nombre: "Palco Rey del Chupe", sub: "Palco de 10 personas", color: "#F8C000", msg: "un palco Rey del Chupe" },
    { id: "intenso", grupo: "palco",   nombre: "Palco El Intenso",    sub: "Palco de 10 personas", color: "#FAEED6", msg: "un palco El Intenso" },
    { id: "pegao",   grupo: "palco",   nombre: "Palco El Pegao",      sub: "Palco de 10 personas", color: "#C9573A", msg: "un palco El Pegao" },
    { id: "vip",     grupo: "vip",     nombre: "VIP",                 sub: "Con silla",            color: "#B02C48", msg: "boletas VIP con silla" },
    { id: "platino", grupo: "general", nombre: "Platino",             sub: "Entrada general",      color: "#E5C8B6", msg: "boletas de entrada general (Platino)" }
  ],

  
  puntosVenta: [
    { id: "ist",     municipio: "chia",   nombre: "IST",        direccion: "Cra. 9 #14-85, Chía", horario: "Lunes a sábado, de 11:30 a. m. a 7 p. m.", lat: 4.8631789, lng: -74.0582646 },
    { id: "catrina", municipio: "cajica", nombre: "La Catrina", direccion: "Cajicá",              horario: "",                                         lat: 4.9178177, lng: -74.0239987 }
  ],

  
  
  sorteo: { activo: false },

  productor: "Dugoent Producciones S.A.S.",
  
  politicaUrl: "https://sancormgmt-blip.github.io/rasca-salinera/politica-datos.html",
  basesUrl: "",                                           

  
  formUrl: "",
  
  pixelId: "",

  
  mensajes: {
    palco:   "Hola, quiero comprar {que} para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    vip:     "Hola, quiero comprar {que} para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    general: "Hola, quiero comprar {que} para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    libre:   "Hola, quiero información de las boletas de La Rasca Salinera del 5 de diciembre.",
    
    bf:      "Hola, quiero comprar {que} al precio de Black Friday ({precio} por persona) para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    
    puntoSinDireccion: "Hola, quiero comprar boletas de La Rasca Salinera del 5 de diciembre en {lugar} ({municipio}). ¿Me indican la dirección y el horario?",
    
    combo:   "Hola, quiero el combo de boleta con bus de ida y vuelta desde {municipio} para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    
    municipio: "Hola, quiero comprar boletas de La Rasca Salinera del 5 de diciembre. Estoy en {municipio}. ¿Me indican cómo hacerlo?",
    punto:     "Hola, quiero comprar boletas de La Rasca Salinera del 5 de diciembre en el punto de venta «{punto}» ({municipio}). ¿Me confirman horario y precios?"
  }
};
