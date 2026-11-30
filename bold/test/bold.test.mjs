import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { handle } from "../worker/index.js";
import { integrityHash, webhookSignature, precioVigente } from "../worker/lib.js";
import { CATALOGO } from "../worker/catalogo.js";
import { envLocal } from "../dev-server.mjs";

const HOY = Date.parse("2026-11-30T10:00:00-05:00");
const MANANA = Date.parse("2026-12-01T10:00:00-05:00");
const COMPRADOR = { nombre: "Ana Maria Perez", cedula: "1.020.304.050", email: "Ana@Correo.com", celular: "300 123 4567", acepta: true };

const call = (env, now, metodo, ruta, cuerpo, headers = {}) =>
  handle(new Request(`http://x${ruta}`, { method: metodo, headers: { "content-type": "application/json", ...headers }, body: cuerpo === undefined ? undefined : typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo) }), env, { now: () => now });

test("hash de integridad: ejemplo de la documentación de Bold", async () => {
  // Cadena textual del ejemplo oficial: inv0334 + 39400 + COP + llave
  const cadena = "inv033439400COPkgfq2nN0o52XqnuXZWIN2F";
  const esperado = createHash("sha256").update(cadena).digest("hex");
  assert.equal(await integrityHash("inv0334", 39400, "COP", "kgfq2nN0o52XqnuXZWIN2F"), esperado);
});

test("firma del webhook = HMAC-SHA256 hex de base64(cuerpo)", async () => {
  const { createHmac } = await import("node:crypto");
  const cuerpo = Buffer.from('{"a":1}');
  const ref = createHmac("sha256", "llave").update(cuerpo.toString("base64")).digest("hex");
  assert.equal(await webhookSignature(new Uint8Array(cuerpo), "llave"), ref);
});

test("firma con llave vacía (sandbox) coincide con HMAC de referencia", async () => {
  const { createHmac } = await import("node:crypto");
  const cuerpo = Buffer.from('{"x":2}');
  const ref = createHmac("sha256", "").update(cuerpo.toString("base64")).digest("hex");
  assert.equal(await webhookSignature(new Uint8Array(cuerpo), ""), ref);
});

test("precios por fecha: 2x1 hasta 23:59 del 30-nov; 00:00 del 1-dic pasa solo a precio por persona; cierra el 5-dic", () => {
  const en = (iso) => Date.parse(iso);
  const hoy = precioVigente(CATALOGO.vip, HOY).ventana;
  assert.deepEqual([hoy.total, hoy.unidadesPorPack], [124000, 2]);
  assert.deepEqual([precioVigente(CATALOGO.platino, HOY).ventana.total, precioVigente(CATALOGO.platino, HOY).ventana.unidadesPorPack], [89900, 2]);
  const ultimo = precioVigente(CATALOGO.vip, en("2026-11-30T23:59:59-05:00")).ventana;
  assert.equal(ultimo.unidadesPorPack, 2); // todavía 2x1
  const medianoche = precioVigente(CATALOGO.vip, en("2026-12-01T00:00:00-05:00")).ventana;
  assert.deepEqual([medianoche.total, medianoche.unidadesPorPack], [124000, 1]); // cambia sola
  const plat = precioVigente(CATALOGO.platino, en("2026-12-05T23:59:00-05:00")).ventana;
  assert.deepEqual([plat.total, plat.unidadesPorPack], [89900, 1]);
  assert.equal(precioVigente(CATALOGO.vip, en("2026-12-06T00:00:00-05:00")).sinPrecio, true);
  assert.equal(precioVigente(CATALOGO.vip, en("2026-11-29T23:59:59-05:00")).sinPrecio, true); // antes de la oferta
  // el cambio es por hora de Colombia, no UTC: 04:59 UTC del 1-dic aún es 23:59 del 30-nov
  assert.equal(precioVigente(CATALOGO.vip, en("2026-12-01T04:59:59Z")).ventana.unidadesPorPack, 2);
  assert.equal(precioVigente(CATALOGO.vip, en("2026-12-01T05:00:00Z")).ventana.unidadesPorPack, 1);
});

test("el monto lo pone el servidor; hoy 2x1 y desde el 1-dic por persona", async () => {
  const env = envLocal();
  const r = await call(env, HOY, "POST", "/api/orden", { producto: "vip", packs: 1, amount: 1, ...COMPRADOR });
  assert.equal(r.status, 201);
  const o = await r.json();
  assert.equal(o.amount, "124000"); // ignoró amount: 1 del navegador
  assert.equal(o.integritySignature, await integrityHash(o.orderId, 124000, "COP", env.BOLD_SECRET_KEY));
  assert.ok(!JSON.stringify(o).includes(env.BOLD_SECRET_KEY));
  const m = await call(env, MANANA, "POST", "/api/orden", { producto: "vip", packs: 2, ...COMPRADOR, email: "otro@correo.com" });
  assert.equal(m.status, 201);
  assert.equal((await m.json()).amount, "248000"); // 2 personas a 124.000
  const cat = await (await call(env, MANANA, "GET", "/api/catalogo")).json();
  assert.deepEqual([cat.productos[0].total, cat.productos[0].unidadesPorPack, cat.productos[0].maxPacks], [124000, 1, 6]);
  const finVenta = Date.parse("2026-12-06T00:00:00-05:00");
  assert.equal((await call(env, finVenta, "POST", "/api/orden", { producto: "vip", packs: 1, ...COMPRADOR })).status, 409);
});

test("validación de comprador y límites por compra", async () => {
  const env = envLocal();
  assert.equal((await call(env, HOY, "POST", "/api/orden", { producto: "vip", packs: 1, ...COMPRADOR, acepta: false })).status, 400);
  assert.equal((await call(env, HOY, "POST", "/api/orden", { producto: "vip", packs: 4, ...COMPRADOR })).status, 400); // 4 x 2 = 8 > 6
  assert.equal((await call(env, MANANA, "POST", "/api/orden", { producto: "vip", packs: 7, ...COMPRADOR })).status, 400);
  assert.equal((await call(env, HOY, "POST", "/api/orden", { producto: "palco", packs: 1, ...COMPRADOR })).status, 400);
  assert.equal((await call(env, HOY, "POST", "/api/orden", { producto: "vip", packs: 1, ...COMPRADOR, celular: "123" })).status, 400);
});

async function evento(env, orden, tipo, total, firmaMala) {
  const cuerpo = JSON.stringify({ id: crypto.randomUUID(), type: tipo, subject: "PAY-1", data: { payment_id: "PAY-1", amount: { currency: "COP", total }, metadata: { reference: orden.orderId }, payment_method: "PSE" } });
  const firma = firmaMala ? "00" : await webhookSignature(new TextEncoder().encode(cuerpo), ""); // sandbox = llave vacía
  return call(env, HOY, "POST", "/api/webhook", cuerpo, { "x-bold-signature": firma });
}

test("webhook: firma inválida 400; aprobado marca pagada; repetido es idempotente; admin lista", async () => {
  const env = envLocal();
  const orden = await (await call(env, HOY, "POST", "/api/orden", { producto: "platino", packs: 2, ...COMPRADOR })).json();
  assert.equal(orden.amount, "179800");
  assert.equal((await evento(env, orden, "SALE_APPROVED", 179800, true)).status, 400);
  assert.equal((await (await call(env, HOY, "GET", `/api/orden/${orden.orderId}`)).json()).estado, "reservada");
  assert.equal((await evento(env, orden, "SALE_APPROVED", 179800)).status, 200);
  const rep = await (await evento(env, orden, "SALE_APPROVED", 179800)).json();
  assert.equal(rep.repetido, true);
  const estado = await (await call(env, HOY, "GET", `/api/orden/${orden.orderId}`)).json();
  assert.equal(estado.estado, "pagada");
  assert.ok(!("comprador" in estado)); // el estado público no filtra datos personales
  assert.equal((await call(env, HOY, "GET", "/api/admin/pagadas")).status, 401);
  const lista = await (await call(env, HOY, "GET", "/api/admin/pagadas", undefined, { authorization: `Bearer ${env.ADMIN_TOKEN}` })).json();
  assert.equal(lista.ordenes.length, 1);
  assert.equal(lista.ordenes[0].comprador.cedula, "1020304050");
  assert.equal(lista.ordenes[0].unidades, 4);
});

test("webhook con monto distinto no da por pagada la orden", async () => {
  const env = envLocal();
  const orden = await (await call(env, HOY, "POST", "/api/orden", { producto: "vip", packs: 1, ...COMPRADOR })).json();
  const r = await (await evento(env, orden, "SALE_APPROVED", 1000)).json();
  assert.equal(r.alerta, true);
  assert.equal((await (await call(env, HOY, "GET", `/api/orden/${orden.orderId}`)).json()).estado, "reservada");
});

test("cupo, reservas que vencen y cierre manual", async () => {
  const antes = CATALOGO.vip.cupo;
  CATALOGO.vip.cupo = 4; // 2 paquetes
  try {
    const env = envLocal();
    const c = (n) => ({ producto: "vip", packs: 1, ...COMPRADOR, email: `u${n}@correo.com` });
    assert.equal((await call(env, HOY, "POST", "/api/orden", c(1))).status, 201);
    assert.equal((await call(env, HOY, "POST", "/api/orden", c(2))).status, 201);
    assert.equal((await call(env, HOY, "POST", "/api/orden", c(3))).status, 409); // agotado
    const despues = HOY + 16 * 60 * 1000; // las reservas vencen a los 15 min y liberan cupo
    assert.equal((await call(env, despues, "POST", "/api/orden", c(3))).status, 201);
    const adm = { authorization: `Bearer ${env.ADMIN_TOKEN}` };
    await call(env, despues, "POST", "/api/admin/cerrar", { producto: "platino", cerrado: true }, adm);
    assert.equal((await call(env, despues, "POST", "/api/orden", { producto: "platino", packs: 1, ...COMPRADOR })).status, 409);
  } finally { CATALOGO.vip.cupo = antes; }
});

test("CORS solo para el origen del sitio", async () => {
  const env = envLocal({ SITE_ORIGINS: "https://sitio.test" });
  const r1 = await call(env, HOY, "GET", "/api/catalogo", undefined, { origin: "https://sitio.test" });
  assert.equal(r1.headers.get("access-control-allow-origin"), "https://sitio.test");
  const r2 = await call(env, HOY, "GET", "/api/catalogo", undefined, { origin: "https://malo.test" });
  assert.equal(r2.headers.get("access-control-allow-origin"), null);
});
