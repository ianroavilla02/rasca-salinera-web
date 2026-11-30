// Funciones puras del módulo Bold. Sin red ni estado: se prueban solas.
// Fuente: developers.bold.co (hash de integridad y webhook), leída el 2026-11-30.

const enc = new TextEncoder();

function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Hash de integridad del botón: SHA-256 de {orderId}{monto}{divisa}{llaveSecreta}, sin separadores.
// Con monto abierto el monto es 0 (aquí nunca se usa: el monto siempre es cerrado).
export async function integrityHash(orderId, amount, currency, secretKey) {
  const cadena = `${orderId}${amount}${currency}${secretKey}`;
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(cadena)));
}

function bytesToBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

// Firma del webhook: HMAC-SHA256 (hex) de base64(cuerpo crudo), con la llave secreta.
// En pruebas (sandbox) Bold documenta que la llave es la cadena vacía.
export async function webhookSignature(rawBytes, secretKey) {
  // WebCrypto rechaza llaves de largo cero. HMAC rellena la llave con ceros hasta el bloque, así que [0x00] equivale a la llave vacía de pruebas.
  const kb = secretKey === "" ? new Uint8Array([0]) : enc.encode(secretKey);
  const key = await crypto.subtle.importKey("raw", kb, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign("HMAC", key, enc.encode(bytesToBase64(rawBytes)));
  return hex(firma);
}

// Comparación en tiempo constante (sin salir al primer carácter distinto).
export function iguales(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Ventana de precio vigente en `ahoraMs`. Devuelve {ventana} o {sinPrecio:true, nota}.
export function precioVigente(producto, ahoraMs) {
  for (const v of producto.precios) {
    if (ahoraMs >= Date.parse(v.desde) && ahoraMs < Date.parse(v.hasta)) {
      if (v.total === null || v.total === undefined) return { sinPrecio: true, nota: v.nota || "PENDIENTE" };
      return { ventana: v };
    }
  }
  return { sinPrecio: true, nota: "Fuera de las fechas de venta" };
}

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Valida los datos del comprador. Devuelve {ok, datos} o {ok:false, error}.
export function validarComprador(b) {
  const nombre = String(b.nombre || "").trim().replace(/\s+/g, " ");
  const cedula = String(b.cedula || "").replace(/[.\s-]/g, "");
  const email = String(b.email || "").trim().toLowerCase();
  const celular = String(b.celular || "").replace(/[\s()-]/g, "").replace(/^\+?57/, "");
  if (nombre.length < 5 || nombre.length > 80) return { ok: false, error: "Escriba su nombre completo." };
  if (!/^\d{5,12}$/.test(cedula)) return { ok: false, error: "La cédula debe tener solo números." };
  if (!RE_EMAIL.test(email) || email.length > 120) return { ok: false, error: "El correo no es válido." };
  if (!/^3\d{9}$/.test(celular)) return { ok: false, error: "El celular debe tener 10 dígitos y empezar por 3." };
  if (b.acepta !== true) return { ok: false, error: "Debe aceptar el tratamiento de datos." };
  return { ok: true, datos: { nombre, cedula, email, celular } };
}

export function nuevoOrderId(ahoraMs) {
  const r = crypto.getRandomValues(new Uint8Array(4));
  return `RS-${ahoraMs.toString(36).toUpperCase()}-${hex(r).toUpperCase()}`; // alfanumérico y guiones
}
