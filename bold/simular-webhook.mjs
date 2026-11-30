// Simula el aviso firmado de Bold contra el servidor local (3950). Solo pruebas: firma con llave vacía (sandbox).
// Uso: node bold/simular-webhook.mjs <orderId> <monto> [SALE_APPROVED|SALE_REJECTED]
import { webhookSignature } from "./worker/lib.js";
const [orderId, monto, tipo = "SALE_APPROVED"] = process.argv.slice(2);
if (!orderId || !monto) { console.error("Uso: node bold/simular-webhook.mjs <orderId> <monto> [tipo]"); process.exit(1); }
const cuerpo = JSON.stringify({ id: crypto.randomUUID(), type: tipo, subject: "SIM-" + orderId, source: "/payments/links", spec_version: "1.0", time: Date.now() * 1e6,
  data: { payment_id: "SIM-" + orderId, amount: { currency: "COP", total: Number(monto) }, metadata: { reference: orderId }, payment_method: "PSE", integration: "BUTTON" }, datacontenttype: "application/json" });
const firma = await webhookSignature(new TextEncoder().encode(cuerpo), "");
const r = await fetch(`http://127.0.0.1:${process.env.PORT || 3950}/api/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-bold-signature": firma }, body: cuerpo });
console.log(r.status, await r.text());
