/**
 * LISTA DE INVITADOS · receptor de registros (Google Apps Script + hoja de Google privada). Sin backend propio.
 * La página manda el registro por POST (los datos personales NO viajan en la dirección). Valida, evita duplicados (mismo correo o mismo celular),
 * guarda una fila y responde SIEMPRE lo mismo, haya o no un registro previo: nadie puede averiguar si un correo o celular ya está en la lista.
 * GET no guarda nada (solo responde que el servicio está activo).
 *
 * Qué guarda: nombre, celular, correo, municipio, las declaraciones (mayor de 18, condiciones, datos, sigue a Dugoent, sigue a GROWTH*Stars,
 * novedades), la versión de la autorización, la política, el origen (utm) y el tiempo que tardó el formulario.
 * Las columnas `cortesia` y `nota` son para que el equipo marque a quién se le entrega cortesía.
 *
 * Cómo se publica: Extensiones > Apps Script en la hoja, pegar este archivo, ejecutar `preparar`, y publicar como aplicación web (ejecutar como: yo; acceso: cualquier persona).
 *
 * Protecciones (la dirección /exec irá en un repo público, así que se asume que alguien intentará llenar la hoja):
 *  - validación completa en el servidor; honeypot; duplicados por correo y por celular;
 *  - límite global de frecuencia (MAX_POR_MINUTO) y tope de filas (MAX_FILAS); pasado el cierre no guarda nada;
 *  - el tiempo mínimo (`tms`) lo manda el navegador y por eso NO es una barrera real, solo descarta envíos instantáneos.
 *
 * Los datos son personales (Ley 1581 de 2012): la hoja es privada, se comparte solo con quien la necesita y no se publica.
 * Los pasos «sigue a Dugoent» y «sigue a GROWTH*Stars» son una declaración de la persona: Instagram no permite verificarlos desde la página.
 */

var EVENTO = 'rasca-salinera';
var HOJA = 'Registros';
var CIERRE = new Date('2026-12-04T18:00:00-05:00');   // viernes 4 de diciembre, 6:00 p. m., hora de Colombia
var MIN_MS_FORMULARIO = 3000;                          // menos que esto = un programa, no una persona (la cifra la manda el navegador)
var MAX_POR_MINUTO = 120;                              // registros aceptados por minuto, en total
var MAX_FILAS = 20000;                                 // tope de la hoja
var COLUMNAS = ['fecha', 'evento', 'nombre', 'celular', 'correo', 'municipio', 'sigue_dugoent', 'sigue_gs', 'novedades', 'mayor_18',
  'acepta_bases', 'autoriza_datos', 'autorizacion_version', 'politica', 'utm_content', 'utm_source', 'utm_medium', 'utm_campaign', 'tms',
  'cortesia', 'nota'];

/* ---------- entrada ---------- */
function doPost(e) { return atender(e && e.parameter ? e.parameter : {}); }

function doGet() { return salida({ estado: 'activo' }); }

function atender(p) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return salida({ estado: 'ocupado' });
  }
  try {
    registrar(p);                       // el resultado se registra en el log, pero a quien llama se le responde igual
    return salida({ estado: 'ok' });
  } catch (err) {
    console.error(err);
    return salida({ estado: 'ok' });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- lógica (devuelve el estado; no toca la respuesta HTTP, así se puede probar) ---------- */
function registrar(p) {
  if (p.sitio) return 'ok';                                                   // trampa de bots: no se guarda
  var ms = parseInt(p.tms, 10);
  if (isNaN(ms)) return 'invalido';
  if (ms < MIN_MS_FORMULARIO) return 'ok';                                    // demasiado rápido: no se guarda, no se avisa
  if (new Date() >= CIERRE) return 'cerrado';
  if (!dentroDelLimite()) return 'limite';

  var v = {
    evento: String(p.evento || ''),
    nombre: texto(p.nombre, 80),
    celular: String(p.celular || '').replace(/\D/g, ''),
    correo: String(p.correo || '').trim().toLowerCase(),
    municipio: texto(p.municipio, 40)
  };
  if (v.evento !== EVENTO) return 'invalido';
  if (p.mayor_18 !== 'si' || p.acepta_bases !== 'si' || p.autoriza_datos !== 'si' || p.sigue_dugoent !== 'si' || p.sigue_gs !== 'si') return 'invalido';
  if (v.nombre.length < 5) return 'invalido';
  if (!/^3\d{9}$/.test(v.celular)) return 'invalido';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.correo)) return 'invalido';
  if (!v.municipio) return 'invalido';

  var hoja = hojaRegistros();
  var ultima = hoja.getLastRow();
  if (ultima >= MAX_FILAS) return 'lleno';
  if (ultima > 1) {
    var iCorreo = COLUMNAS.indexOf('correo'), iCel = COLUMNAS.indexOf('celular'), iEv = COLUMNAS.indexOf('evento');
    var datos = hoja.getRange(2, 1, ultima - 1, COLUMNAS.length).getValues();
    for (var i = 0; i < datos.length; i++) {
      if (String(datos[i][iEv]) !== EVENTO) continue;
      if (String(datos[i][iCorreo]).toLowerCase() === v.correo || String(datos[i][iCel]) === v.celular) {
        return 'ya-registrado';                                                // no se guarda; a quien llama se le responde 'ok'
      }
    }
  }

  var extra = {
    sigue_dugoent: 'si', sigue_gs: 'si', novedades: p.novedades === 'si' ? 'si' : 'no', mayor_18: 'si', acepta_bases: 'si', autoriza_datos: 'si',
    autorizacion_version: texto(p.autorizacion_version, 40), politica: texto(p.politica, 300),
    utm_content: codigo(p.utm_content) || 'directo', utm_source: codigo(p.utm_source), utm_medium: codigo(p.utm_medium), utm_campaign: codigo(p.utm_campaign),
    tms: String(ms), cortesia: '', nota: ''
  };
  var fila = COLUMNAS.map(function (c) {
    if (c === 'fecha') return new Date();
    return v.hasOwnProperty(c) ? v[c] : extra[c];
  });
  var rango = hoja.getRange(ultima + 1, 1, 1, COLUMNAS.length);
  rango.setNumberFormats([COLUMNAS.map(function (c) { return c === 'fecha' ? 'yyyy-mm-dd hh:mm:ss' : '@'; })]);   // texto: nada se evalúa como fórmula
  rango.setValues([fila]);
  return 'ok';
}

function dentroDelLimite() {
  var cache = CacheService.getScriptCache(), clave = 'n' + Math.floor(Date.now() / 60000);
  var n = parseInt(cache.get(clave) || '0', 10) + 1;
  cache.put(clave, String(n), 120);
  return n <= MAX_POR_MINUTO;
}

function texto(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max); }
function codigo(s) { return texto(s, 60).replace(/[^\w.\-\s]/g, ''); }

function salida(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- hojas ---------- */
function hojaRegistros() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheetByName(HOJA);
  if (!hoja) { hoja = libro.getSheets()[0]; hoja.setName(HOJA); }
  if (hoja.getLastRow() === 0) hoja.appendRow(COLUMNAS);
  return hoja;
}

/** Se corre una vez desde el editor (paso 3). */
function preparar() {
  var hoja = hojaRegistros();
  hoja.setFrozenRows(1);
  hoja.getRange(1, 1, 1, COLUMNAS.length).setFontWeight('bold').setBackground('#F8C000');
}

/* ---------- pruebas desde el editor ---------- */
function pruebaRegistro() {
  var r = registrar({
    evento: EVENTO, nombre: 'Prueba del Script', celular: '3000000000', correo: 'prueba-script@example.com', municipio: 'chia',
    utm_content: 'prueba-script', mayor_18: 'si', acepta_bases: 'si', autoriza_datos: 'si', sigue_dugoent: 'si', sigue_gs: 'si', novedades: 'no',
    autorizacion_version: 'prueba', tms: '60000'
  });
  console.log('Resultado: ' + r + ' (esperado: ok la primera vez, ya-registrado la segunda; a la página siempre se le responde ok)');
}

function borrarPruebas() {
  var hoja = hojaRegistros(), i = COLUMNAS.indexOf('utm_content'), n = 0;
  for (var f = hoja.getLastRow(); f >= 2; f--) {
    if (String(hoja.getRange(f, i + 1).getValue()).indexOf('prueba') === 0) { hoja.deleteRow(f); n++; }
  }
  console.log('Filas de prueba borradas: ' + n);
}
