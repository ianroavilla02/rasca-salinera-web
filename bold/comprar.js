(() => {
  const API = window.RS_API || "";
  const $ = (id) => document.getElementById(id);
  const cop = (n) => "$" + Number(n).toLocaleString("es-CO");
  let sel = null; // producto elegido (objeto del catálogo)

  const E = window.EVENTO || {};
  $("prod").textContent = E.productor || "el productor";
  $("pol").href = E.politicaUrl || "#";

  function llenarCantidad(p) {
    const s = $("packs"); s.textContent = "";
    $("lpacks").textContent = p.unidadesPorPack > 1 ? "Cantidad de ofertas (cada una trae " + p.unidadesPorPack + " boletas)" : "Cantidad de boletas";
    for (let n = 1; n <= p.maxPacks; n++) { const o = document.createElement("option"); o.value = n; o.textContent = n; s.append(o); }
  }

  function revisar() { $("pagar").disabled = !(sel && $("acepta").checked); }

  async function cargar() {
    const r = await fetch(`${API}/api/catalogo`, { cache: "no-store" });
    const { productos, ambiente } = await r.json();
    $("amb").hidden = ambiente === "production";
    const cont = $("productos"); cont.textContent = "";
    for (const p of productos) {
      const l = document.createElement("label");
      l.className = "op"; l.setAttribute("aria-disabled", String(!p.vendible));
      const i = document.createElement("input"); i.type = "radio"; i.name = "p"; i.value = p.id; i.disabled = !p.vendible;
      i.addEventListener("change", () => { sel = p; llenarCantidad(p); revisar(); });
      const b = document.createElement("b"); b.textContent = `${p.nombre} · ${p.vendible ? cop(p.total) : "no disponible"}${p.vendible && p.unidadesPorPack === 1 ? " por persona" : ""}`;
      const s = document.createElement("small"); s.textContent = p.vendible ? p.detalle : (p.motivo || "");
      l.append(i, b, s); cont.append(l);
    }
  }

  function cargarBold() {
    return new Promise((ok, fail) => {
      if (window.BoldCheckout) return ok();
      window.addEventListener("boldCheckoutLoaded", ok, { once: true });
      window.addEventListener("boldCheckoutLoadFailed", () => fail(new Error("bold")), { once: true });
      const s = document.createElement("script"); s.src = "https://checkout.bold.co/library/boldPaymentButton.js"; document.head.append(s);
    });
  }

  $("acepta").addEventListener("change", revisar);
  $("f").addEventListener("submit", async (ev) => {
    ev.preventDefault(); $("err").textContent = ""; $("pagar").disabled = true;
    try {
      const r = await fetch(`${API}/api/orden`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ producto: sel.id, packs: Number($("packs").value), nombre: $("nombre").value, cedula: $("cedula").value, email: $("email").value, celular: $("celular").value, acepta: $("acepta").checked })
      });
      const o = await r.json();
      if (!r.ok) throw new Error(o.error || "No se pudo crear la compra.");
      try { sessionStorage.setItem("rs_orden", o.orderId); } catch {}
      await cargarBold();
      new window.BoldCheckout({
        orderId: o.orderId, currency: o.currency, amount: o.amount, apiKey: o.apiKey, integritySignature: o.integritySignature,
        description: o.description, redirectionUrl: o.redirectionUrl, renderMode: "embedded",
        customerData: JSON.stringify(o.customerData)
      }).open();
    } catch (e) { $("err").textContent = e.message === "bold" ? "No se pudo abrir el pago. Intente de nuevo." : e.message; }
    revisar(); sel = null; cargar();
  });

  cargar().catch(() => { $("productos").textContent = "No se pudo cargar. Escríbanos por WhatsApp."; });
})();
