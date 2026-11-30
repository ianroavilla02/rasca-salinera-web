// Worker de venta Bold para La Rasca Salinera (VIP y Platino).
// Hace solo lo que no puede vivir en el navegador: calcular el monto y el hash con la llave secreta,
// recibir el webhook firmado y llevar la lista de pagos que Dugoent convierte en boleta.
//
// Variables (nunca en el repo): BOLD_API_KEY (llave de identidad), BOLD_SECRET_KEY (secreto),
// ADMIN_TOKEN (secreto), BOLD_ENV ("sandbox" | "production"), SITE_ORIGINS ("https://a,https://b"),
// REDIRECTION_URL. Almacenamiento: KV enlazado como RS_KV.

import { CATALOGO, MONEDA, MAX_UNIDADES_POR_ORDEN } from "./catalogo.js";
import { integrityHash, webhookSignature, iguales, precioVigente, validarComprador, nuevoOrderId } from "./lib.js";

const RESERVA_MS = 15 * 60 * 1000;
const MAX_RESERVAS_ABIERTAS_POR_CORREO = 3;

const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });

function cors(req, env) {
  const origen = req.headers.get("origin") || "";
  const ok = String(env.SITE_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return ok.includes(origen)
    ? { "access-control-allow-origin": origen, "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST,OPTIONS", vary: "origin" }
    : {};
}

async function ordenes(env) {
  const out = [];
  let cursor;
  do {
    const r = await env.RS_KV.list({ prefix: "orden:", cursor });
    for (const k of r.keys) out.push(await env.RS_KV.get(k.name, { type: "json" }));
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  return out.filter(Boolean);
}

// Boletas comprometidas por producto: pagadas + reservas vigentes. Las expiradas no cuentan.
function comprometidas(lista, producto, ahora) {
  return lista
    .filter((o) => o.producto === producto && (o.estado === "pagada" || (o.estado === "reservada" && o.expira > ahora)))
    .reduce((s, o) => s + o.unidades, 0);
}

async function estadoProducto(env, id, lista, ahora) {
  const p = CATALOGO[id];
  const pv = precioVigente(p, ahora);
  const cerrado = (await env.RS_KV.get(`cerrado:${id}`)) === "1";
  const usado = comprometidas(lista, id, ahora);
  const disponibles = p.cupo === null ? null : Math.max(0, p.cupo - usado);
  const upp = pv.sinPrecio ? 1 : pv.ventana.unidadesPorPack;
  return {
    id, nombre: p.nombre, detalle: pv.sinPrecio ? "" : pv.ventana.detalle, unidadesPorPack: upp,
    maxPacks: Math.floor(MAX_UNIDADES_POR_ORDEN / upp),
    total: pv.sinPrecio ? null : pv.ventana.total, moneda: MONEDA,
    vendible: !pv.sinPrecio && !cerrado && (disponibles === null || disponibles >= upp),
    motivo: pv.sinPrecio ? pv.nota : cerrado ? "Cerrado por Dugoent" : disponibles !== null && disponibles < upp ? "Agotado" : null,
    disponibles
  };
}

export async function handle(req, env, { now = Date.now } = {}) {
  const url = new URL(req.url);
  const ruta = url.pathname;
  const h = cors(req, env);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  const ahora = now();

  try {
    // ---- público ----
    if (req.method === "GET" && ruta === "/api/catalogo") {
      const lista = await ordenes(env);
      const productos = [];
      for (const id of Object.keys(CATALOGO)) productos.push(await estadoProducto(env, id, lista, ahora));
      return json({ productos, ambiente: env.BOLD_ENV || "sandbox" }, 200, h);
    }

    if (req.method === "POST" && ruta === "/api/orden") {
      let b;
      try { b = await req.json(); } catch { return json({ error: "Solicitud inválida." }, 400, h); }
      const p = CATALOGO[b.producto];
      if (!p) return json({ error: "Localidad no disponible." }, 400, h);
      const packs = Number(b.packs);
      const v = validarComprador(b);
      if (!v.ok) return json({ error: v.error }, 400, h);

      const pv = precioVigente(p, ahora);
      if (pv.sinPrecio) return json({ error: "Esta oferta no está disponible ahora." }, 409, h);
      const upp = pv.ventana.unidadesPorPack;
      const maxPacks = Math.floor(MAX_UNIDADES_POR_ORDEN / upp);
      if (!Number.isInteger(packs) || packs < 1 || packs > maxPacks) return json({ error: `Entre 1 y ${maxPacks} por compra.` }, 400, h);
      if ((await env.RS_KV.get(`cerrado:${b.producto}`)) === "1") return json({ error: "Esta localidad está cerrada para venta en línea." }, 409, h);

      const lista = await ordenes(env);
      const unidades = packs * upp;
      if (p.cupo !== null && comprometidas(lista, b.producto, ahora) + unidades > p.cupo) return json({ error: "Ya no quedan boletas para esa compra." }, 409, h);
      const abiertas = lista.filter((o) => o.comprador.email === v.datos.email && o.estado === "reservada" && o.expira > ahora).length;
      if (abiertas >= MAX_RESERVAS_ABIERTAS_POR_CORREO) return json({ error: "Tiene compras sin terminar. Intente en unos minutos." }, 429, h);

      const amount = pv.ventana.total * packs; // el monto sale SOLO del catálogo
      const id = nuevoOrderId(ahora);
      const orden = {
        id, producto: b.producto, packs, unidades, amount, currency: MONEDA,
        estado: "reservada", creada: ahora, expira: ahora + RESERVA_MS,
        comprador: v.datos, paymentId: null, emitida: false, ambiente: env.BOLD_ENV || "sandbox"
      };
      await env.RS_KV.put(`orden:${id}`, JSON.stringify(orden));

      const integritySignature = await integrityHash(id, amount, MONEDA, env.BOLD_SECRET_KEY);
      return json({
        orderId: id, amount: String(amount), currency: MONEDA, apiKey: env.BOLD_API_KEY, integritySignature,
        description: `La Rasca Salinera · ${p.nombre} x${unidades}`.slice(0, 100),
        redirectionUrl: `${env.REDIRECTION_URL}?orden=${encodeURIComponent(id)}`,
        expirationDate: String((ahora + RESERVA_MS) * 1_000_000), // nanosegundos; SIN VERIFICAR la unidad exacta en sandbox
        customerData: { email: v.datos.email, fullName: v.datos.nombre, phone: v.datos.celular, dialCode: "+57", documentNumber: v.datos.cedula, documentType: "CC" }
      }, 201, h);
    }

    const m = ruta.match(/^\/api\/orden\/([A-Z0-9-]+)$/);
    if (req.method === "GET" && m) {
      const o = await env.RS_KV.get(`orden:${m[1]}`, { type: "json" });
      if (!o) return json({ error: "No existe." }, 404, h);
      return json({ id: o.id, estado: o.estado, producto: o.producto, unidades: o.unidades, amount: o.amount }, 200, h); // sin datos personales
    }

    // ---- webhook de Bold ----
    if (req.method === "POST" && ruta === "/api/webhook") {
      const raw = new Uint8Array(await req.arrayBuffer());
      const secreto = env.BOLD_ENV === "production" ? env.BOLD_SECRET_KEY : ""; // en pruebas Bold firma con llave vacía
      const esperada = await webhookSignature(raw, secreto);
      if (!iguales(esperada, req.headers.get("x-bold-signature") || "")) return json({ error: "Firma inválida." }, 400);

      let ev;
      try { ev = JSON.parse(new TextDecoder().decode(raw)); } catch { return json({ error: "JSON inválido." }, 400); }
      const ref = ev?.data?.metadata?.reference;
      const paymentId = ev?.data?.payment_id || ev?.subject;
      const o = ref ? await env.RS_KV.get(`orden:${ref}`, { type: "json" }) : null;
      if (!o) { // pago sin orden conocida: se guarda para conciliar a mano, y se responde 200 para que Bold no reintente
        await env.RS_KV.put(`huerfano:${ev?.id || paymentId || ahora}`, JSON.stringify({ recibido: ahora, tipo: ev?.type, ref, paymentId, total: ev?.data?.amount?.total }));
        return json({ ok: true, huerfano: true });
      }
      if (ev.type === "SALE_APPROVED") {
        if (o.estado === "pagada") {
          if (o.paymentId !== paymentId) { o.pagosExtra = [...(o.pagosExtra || []), paymentId]; await env.RS_KV.put(`orden:${o.id}`, JSON.stringify(o)); } // doble cobro: Dugoent devuelve
          return json({ ok: true, repetido: true });
        }
        if (Number(ev.data?.amount?.total) !== o.amount) { // monto distinto al de la orden: no se da por pagada
          o.alerta = `Monto recibido ${ev.data?.amount?.total} distinto de ${o.amount}`; o.paymentId = paymentId;
          await env.RS_KV.put(`orden:${o.id}`, JSON.stringify(o));
          return json({ ok: true, alerta: true });
        }
        o.estado = "pagada"; o.paymentId = paymentId; o.pagada = ahora; o.metodo = ev.data?.payment_method || null;
        if (ahora > o.expira) o.tardia = true; // llegó después de vencer la reserva: el pago cuenta igual
        await env.RS_KV.put(`orden:${o.id}`, JSON.stringify(o));
      } else if (ev.type === "SALE_REJECTED" && o.estado === "reservada") {
        o.estado = "rechazada"; await env.RS_KV.put(`orden:${o.id}`, JSON.stringify(o));
      } else if (ev.type === "VOID_APPROVED" && o.estado === "pagada") {
        o.estado = "anulada"; await env.RS_KV.put(`orden:${o.id}`, JSON.stringify(o));
      }
      return json({ ok: true });
    }

    // ---- administración de Dugoent (Bearer ADMIN_TOKEN) ----
    if (ruta.startsWith("/api/admin/")) {
      const tk = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!env.ADMIN_TOKEN || !iguales(tk, env.ADMIN_TOKEN)) return json({ error: "No autorizado." }, 401);
      if (req.method === "GET" && ruta === "/api/admin/pagadas") {
        const lista = (await ordenes(env)).filter((o) => o.estado === "pagada").sort((a, b) => a.pagada - b.pagada);
        return json({ ambiente: env.BOLD_ENV || "sandbox", ordenes: lista });
      }
      if (req.method === "POST" && ruta === "/api/admin/emitida") {
        const { id } = await req.json();
        const o = await env.RS_KV.get(`orden:${id}`, { type: "json" });
        if (!o || o.estado !== "pagada") return json({ error: "Orden no pagada." }, 404);
        o.emitida = true; o.emitidaEn = ahora;
        await env.RS_KV.put(`orden:${id}`, JSON.stringify(o));
        return json({ ok: true });
      }
      if (req.method === "POST" && ruta === "/api/admin/cerrar") {
        const { producto, cerrado } = await req.json();
        if (!CATALOGO[producto]) return json({ error: "Localidad desconocida." }, 400);
        await env.RS_KV.put(`cerrado:${producto}`, cerrado ? "1" : "0");
        return json({ ok: true, producto, cerrado: !!cerrado });
      }
    }

    return json({ error: "No existe." }, 404, h);
  } catch (e) {
    console.error("error", e && e.message); // nunca se registran datos del comprador ni llaves
    return json({ error: "Error interno." }, 500, h);
  }
}

export default { fetch: (req, env) => handle(req, env) };
