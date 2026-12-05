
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
    "Bono de parqueadero: $40.000 por toda la noche.",
    "Llegue temprano: en Platino el puesto se coge llegando."
  ],

  
  mapa: { tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", atribucion: "© OpenStreetMap", subdominios: "abc" },

  
  municipios: [
    { id: "zipaquira",  nombre: "Zipaquirá",  lat: 5.0225, lng: -74.0046, zoom: 14, sede: true, puntoSinDireccion: "el local de los hermanos Verdugo" },
    { id: "cajica",     nombre: "Cajicá",     lat: 4.9186, lng: -74.0278, zoom: 14 },
    { id: "chia",       nombre: "Chía",       lat: 4.8614, lng: -74.0586, zoom: 14 },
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
    { id: "vip",     grupo: "vip",     nombre: "VIP",                 sub: "Silla por orden de llegada",            color: "#B02C48", msg: "boletas VIP (silla por orden de llegada)" },
    { id: "platino", grupo: "general", nombre: "Platino",             sub: "",                     color: "#E5C8B6", msg: "boletas de entrada general (Platino)" }
  ],

  
  puntosVenta: [
    { id: "ist",     municipio: "chia",   nombre: "IST",        direccion: "Cra. 9 #14-85, Chía", horario: "Lunes a sábado, de 11:30 a. m. a 7 p. m.", lat: 4.8631789, lng: -74.0582646 },
    { id: "catrina", municipio: "cajica", nombre: "La Catrina", direccion: "Cajicá",              horario: "",                                         lat: 4.9178177, lng: -74.0239987 }
  ],

  
  
  // Lista de invitados: registro para recibir cortesías el día del evento. Lo que va entre [CORCHETES] es un marcador y bloquea el registro en producción.
  participe: {
    activo: true,
    // Cierre del registro: sábado 5 de diciembre, 12:00 m. (hora de Colombia). Extendido por Ian el 2026-12-05
    cierre: "2026-12-05T12:00:00-05:00",
    igDugoent: "@dugoent_producciones",
    igDugoentUrl: "https://www.instagram.com/dugoent_producciones/",
    // Qué se entrega: cortesía asegurada a los primeros 50 por orden de registro; la localidad no se promete
    cortesias: "Cortesía asegurada para las primeras 50 personas con el registro completo. La localidad la define Dugoent según el aforo.",
    cierreTexto: "hoy, sábado 5 de diciembre, a las 12:00 del mediodía.",
    // Avisos a quienes reciben cortesía: dos momentos
    avisoTexto: "Hoy, después del cierre,",
    // Receptor de los registros (Google Apps Script): tools/apps-script-registro.gs. Vacío = el formulario no envía.
    formUrl: "https://script.google.com/macros/s/AKfycbwRkp9OCeYyyHsfZSpCgXRhu7Uma-g_Qw6FFrwAbuUHn5wKu2-BRLPZcaTLBgftIDJ04w/exec"
  },

  productor: "Dugoent Producciones S.A.S.",
  
  // Aviso de privacidad de la lista de invitados (página propia). Vacío = la página muestra un marcador y no recibe registros.
  politicaUrl: "privacidad.html",

  
  pixelId: "2275483333229410",

  
  mensajes: {
    palco:   "Hola, quiero comprar {que} para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    vip:     "Hola, quiero comprar {que} para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    general: "Hola, quiero comprar {que} para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo hacerlo?",
    libre:   "Hola, quiero información de las boletas de La Rasca Salinera del 5 de diciembre.",
    
    
    puntoSinDireccion: "Hola, quiero comprar boletas de La Rasca Salinera del 5 de diciembre en {lugar} ({municipio}). ¿Me indican la dirección y el horario?",
    
    parqueadero: "Hola, quiero el bono de parqueadero toda la noche ($40.000) para La Rasca Salinera del 5 de diciembre. ¿Me indican cómo conseguirlo?",
    
    municipio: "Hola, quiero comprar boletas de La Rasca Salinera del 5 de diciembre. Estoy en {municipio}. ¿Me indican cómo hacerlo?",
    punto:     "Hola, quiero comprar boletas de La Rasca Salinera del 5 de diciembre en el punto de venta «{punto}» ({municipio}). ¿Me confirman horario y precios?"
  }
};
