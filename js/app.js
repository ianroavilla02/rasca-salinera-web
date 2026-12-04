
(function () {
  "use strict";
  var CFG = window.EVENTO, REV = !!window.REVISION;
  var d = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var cop = function (n) { return "$" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var get = function (o, ruta) { return ruta.split(".").reduce(function (a, k) { return a == null ? a : a[k]; }, o); };
  var BOGOTA = "America/Bogota";

  
  var BF = CFG.blackFriday || null, reloj = 0, relojFijo = false, bfEstado = false;
  if (REV) { var qa = new URLSearchParams(location.search).get("ahora"); if (qa && !isNaN(new Date(qa).getTime())) { reloj = new Date(qa).getTime() - Date.now(); relojFijo = true; } }
  function ahora() { return Date.now() + reloj; }
  function bfVigente() { if (!BF) return false; var t = ahora(); return t >= new Date(BF.desde).getTime() && t <= new Date(BF.hasta).getTime(); }
  function precioBF(loc) { return bfVigente() && BF.precios && BF.precios[loc.id] ? BF.precios[loc.id] : 0; }

  
  var PERMITIDOS = { visit: 1, lead: 1, conversion: 1, revenue: 1, source: 1 };
  var utm = (function () {
    var q = new URLSearchParams(location.search), o = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) { if (q.get(k)) o[k] = q.get(k); });
    try {
      if (Object.keys(o).length) sessionStorage.setItem("gs_utm", JSON.stringify(o)); else o = JSON.parse(sessionStorage.getItem("gs_utm") || "{}");
    } catch (e) {}
    return o;
  })();
  var fuente = ["utm_source", "utm_medium", "utm_campaign", "utm_content"].map(function (k) { return utm[k] || ""; }).join("|").replace(/^\|+$/, "") || "directo";
  var pixelListo = false, consentimiento = false;

  window.dataLayer = window.dataLayer || [];
  function emitir(nombre, datos) {
    if (!PERMITIDOS[nombre]) { console.error("[evento] nombre no permitido:", nombre); return; }
    var p = Object.assign({ event: nombre, evento_slug: CFG.slug, source: fuente }, datos || {});
    window.dataLayer.push(p);
    if (pixelListo && consentimiento && window.fbq) { try { window.fbq("trackCustom", nombre, datos || {}); } catch (e) {} }
    if (REV) console.log("[evento]", nombre, p);
  }
  
  window.GSEventos = {
    visit: function (x) { emitir("visit", x); }, lead: function (x) { emitir("lead", x); }, source: function (x) { emitir("source", x); },
    conversion: function (x) { emitir("conversion", x); },
    revenue: function (x) { emitir("revenue", Object.assign({ moneda: "COP" }, x || {})); }
  };

  
  function cargarPixel() {
    if (!CFG.pixelId || pixelListo) return;
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", CFG.pixelId); window.fbq("track", "PageView"); pixelListo = true;
  }
  (function consentimientoCookies() {
    if (!CFG.pixelId) return;
    var v = null; try { v = localStorage.getItem("ck_meta"); } catch (e) {}
    if (v === "si") { consentimiento = true; cargarPixel(); return; }
    if (v === "no") return;
    var caja = $("#cookies"); caja.hidden = false;
    $("#ckSi").onclick = function () { consentimiento = true; try { localStorage.setItem("ck_meta", "si"); } catch (e) {} caja.hidden = true; cargarPixel(); };
    $("#ckNo").onclick = function () { try { localStorage.setItem("ck_meta", "no"); } catch (e) {} caja.hidden = true; };
  })();

  
  var PART = CFG.participe || {};

  
  function pintarBF() {
    var on = bfVigente(); bfEstado = on;
    d.classList.toggle("bf", on);
    $$("[data-bf]").forEach(function (e) { e.hidden = !on; });
    if (!on) return;
    $$("[data-bf-texto]").forEach(function (e) { e.textContent = BF.textoVigencia; });
    CFG.localidades.forEach(function (l) { var el = document.getElementById("bfp-" + l.id); if (el && BF.precios[l.id]) el.textContent = cop(BF.precios[l.id]); });
  }
  pintarBF();

  
  $$("[data-cfg]").forEach(function (el) { var v = get(CFG, el.getAttribute("data-cfg")); if (v != null) el.textContent = v; });
  $$('[data-cfg="participe.cierreTexto"]').forEach(function (el) { el.textContent = el.textContent.replace(/(\d{1,2}:\d{2}) p\. m\./, "$1 p. m."); });   // la hora no se parte en dos renglones
  $$("#linkPolitica, #linkPolitica2, #linkPolitica3").forEach(function (a) { if (CFG.politicaUrl) a.href = CFG.politicaUrl; else { a.removeAttribute("href"); a.removeAttribute("target"); a.textContent = "[POLÍTICA DE DATOS — DUGOENT]"; } });
  var L = CFG.lugar;
  if ($("#linkRuta")) $("#linkRuta").href = "https://www.google.com/maps/dir/?api=1&destination=" + L.lat + "," + L.lng;
  if ($("#linkWaze")) $("#linkWaze").href = "https://waze.com/ul?ll=" + L.lat + "," + L.lng + "&navigate=yes";

  if ($("#notas")) $("#notas").innerHTML = CFG.notas.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("");

  
  function marca() { var c = utm.utm_content || ""; if (/^prueba/i.test(c) && !REV) c = ""; return "[web" + (c ? " · " + c : "") + "] "; }
  function wa(texto) { return "https://wa.me/" + CFG.whatsapp.numero + "?text=" + encodeURIComponent(marca() + texto); }
  function clicWA(producto) { return function () { emitir("lead", { tipo: "whatsapp", producto: producto }); }; }

  
  var DATOS = null;
  
  function vigente(x) {
    if (x && x.siguiente && ahora() >= new Date(x.siguiente.desde).getTime()) return Object.assign({}, x, { precio_persona: x.siguiente.precio_persona, precio_unidad: x.siguiente.precio_unidad || x.precio_unidad, siguiente: null });
    return x;
  }
  function claveEstado() {
    var pasado = DATOS && DATOS.localidades.some(function (l) { return l.siguiente && ahora() >= new Date(l.siguiente.desde).getTime(); });
    return (bfVigente() ? "b" : "-") + (pasado ? "s" : "-");
  }
  var claveVista = "";
  function etiquetaFecha(iso) {
    try { return new Date(iso).toLocaleString("es-CO", { timeZone: BOGOTA, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).replace("a. m.", "a. m.").replace("p. m.", "p. m."); } catch (e) { return ""; }
  }
  function pintarLocalidades() {
    var cont = $("#locLista"), dat = {};
    if (!cont) return;                                       // solo la página «Asegurar mi entrada» tiene el listado
    if (DATOS) DATOS.localidades.forEach(function (l) { dat[l.id] = vigente(l); });
    cont.innerHTML = CFG.localidades.map(function (loc, i) {
      var x = dat[loc.id], bf = precioBF(loc), val = bf || (x && x.precio_persona);
      var precio = val ? "<b class='num'>" + cop(val) + "</b><small>por persona</small>" +
        (!bf && x && x.tipo === "palco" && x.precio_unidad ? "<small class='palco-total'>Palco completo: <span class='num'>" + cop(x.precio_unidad) + "</span></small>" : "") +
        (bf ? "<small class='luego'>Black\u00a0Friday · " + esc(BF.textoVigencia.toLowerCase()) + "</small>"
          : (x.siguiente ? "<small class='luego num'>Desde el " + new Date(x.siguiente.desde).toLocaleDateString("es-CO", { timeZone: BOGOTA, day: "numeric", month: "long" }) + ": " + cop(x.siguiente.precio_persona) + "</small>" : ""))
        : "<b>Consulte</b><small>por WhatsApp</small>";
      var barra = "";
      if (x && x.tipo === "palco") {
        barra = x.palcos_libres > 0 ? "<p class='quedan'>" + (x.palcos_libres === 1 ? "Queda <b class='num'>1</b> palco" : "Quedan <b class='num'>" + x.palcos_libres + "</b> palcos") + "</p>" : "<p class='quedan no'><b>Palcos agotados</b></p>";
      } else if (x && !x.disponible) { barra = "<p class='quedan no'><b>Agotado</b></p>"; }
      var sub = loc.grupo === "palco" || !loc.sub ? "" : "<p class='sub2'>" + esc(loc.sub) + "</p>";
      return "<article class='loc" + (bf ? " bf" : "") + "' style='--c:" + loc.color + "'>" +
        (bf ? "<img class='bf-sello' src='assets/img/sticker-bf.webp' alt='Black Friday' width='120' height='57' loading='lazy'>" : "") +
        "<div class='loc-cab'><div class='loc-id'><h3>" + esc(loc.nombre) + "</h3>" + sub + "</div><div class='precio'>" + precio + "</div></div>" +
        barra + "</article>";
    }).join("");
    $("#locActualizado").textContent = DATOS ? "Precios actualizados el " + etiquetaFecha(DATOS.generado) : "No pudimos leer los precios. Escríbanos por WhatsApp.";
  }
  function cargarDatos() {
    return fetch("data/disponibilidad.json?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        var sd = r.headers.get("Date"), t = sd ? new Date(sd).getTime() : NaN;
        if (!relojFijo && !isNaN(t)) reloj = t - Date.now();
        return r.json();
      })
      .then(function (j) { DATOS = j; })
      .catch(function (e) { if (REV) console.warn("[datos] sin disponibilidad:", e); })
      .then(function () { pintarBF(); pintarLocalidades(); iniciarCuenta(); if (window.__regRevisar) window.__regRevisar(); });
  }

  
  var cuentaTimer = 0, objetivo = null;
  function iniciarCuenta() {
    var cambio = (DATOS && DATOS.etapa && DATOS.etapa.proximo_cambio) || CFG.cuenta.respaldoCambioEtapa;
    claveVista = claveEstado();
    var t0 = ahora(), tCambio = new Date(cambio).getTime(), tEvento = new Date(CFG.fecha).getTime();
    var alCambio = tCambio > t0, bfOn = bfVigente();
    objetivo = bfOn ? new Date(BF.hasta).getTime() : tEvento;
    var fijar = function (sel, t) { var e = $(sel); if (e) e.textContent = t; };   // la cuenta regresiva solo está en la primera página
    var fechaCambio = new Date(tCambio).toLocaleDateString("es-CO", { timeZone: BOGOTA, weekday: "long", day: "numeric", month: "long" });
    if (bfOn) {
      var finBF = new Date(BF.hasta).toLocaleDateString("es-CO", { timeZone: BOGOTA, weekday: "long", day: "numeric", month: "long" }).replace(",", "");
      fijar("#cuentaEb", "Black\u00a0Friday");
      fijar("#cuentaTitulo", "Black\u00a0Friday termina el " + finBF);
      if ($("#cuentaSub")) $("#cuentaSub").textContent = "VIP y Platino con precio de Black\u00a0Friday hasta las 11:59 p.\u00a0m." + (alCambio ? " Los palcos suben el " + fechaCambio.replace(",", "") + "." : "");
      fijar("#cuentaPie", "Cuenta regresiva hasta el fin de Black\u00a0Friday.");
    } else {
      fijar("#cuentaEb", "Sábado 5 de diciembre · Zipaquirá");
      fijar("#cuentaTitulo", "Cuenta regresiva");
      fijar("#cuentaPie", "Cuenta regresiva para la Rasca Salinera.");
    }
    clearInterval(cuentaTimer); tic(); cuentaTimer = setInterval(tic, 1000);
  }
  function tic() {
    if (claveVista !== claveEstado()) { pintarBF(); pintarLocalidades(); iniciarCuenta(); return; }   
    if (document.hidden && cuentaTimer) return;
    if (!$("#cD")) return;                                   // página sin cuenta regresiva
    var r = Math.max(0, objetivo - ahora()), s = Math.floor(r / 1000);
    var dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60, z = function (n) { return (n < 10 ? "0" : "") + n; };
    $("#cD").textContent = z(dd); $("#cH").textContent = z(hh); $("#cM").textContent = z(mm); $("#cS").textContent = z(ss);
  }

  
  function puntosVisibles() { return CFG.puntosVenta.filter(function (p) { return REV || !p.pendiente; }); }
  var leafletEstado = 0, leafletCola = [];                     
  function cargarLeaflet(cb) {
    if (leafletEstado === 2) return cb(true);
    if (leafletEstado === 3) return cb(false);
    leafletCola.push(cb);
    if (leafletEstado === 1) return;
    leafletEstado = 1;
    var fin = function (ok) { leafletEstado = ok ? 2 : 3; leafletCola.splice(0).forEach(function (f) { f(ok); }); };
    var css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.appendChild(css);
    var js = document.createElement("script"); js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    js.onload = function () { fin(!!window.L); }; js.onerror = function () { fin(false); }; document.head.appendChild(js);
    setTimeout(function () { if (leafletEstado === 1) fin(false); }, 9000);
  }
  if (REV) document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (a && /^(https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)|whatsapp:)/i.test(a.getAttribute("href"))) { e.preventDefault(); console.log("[revisión] WhatsApp NO se abre. URL:", a.href); window.__waUltimo = a.href; }
  }, true);
  window.GS = { CFG: CFG, REV: REV, $: $, $$: $$, esc: esc, wa: wa, emitir: emitir, puntosVisibles: puntosVisibles, cargarLeaflet: cargarLeaflet, utm: utm };

  
  if ($("#linkRuta")) $("#linkRuta").addEventListener("click", function () { emitir("lead", { tipo: "como_llegar", destino: "evento", origen: "mapa" }); });
  if ($("#linkWaze")) $("#linkWaze").addEventListener("click", function () { emitir("lead", { tipo: "waze", destino: "evento", origen: "mapa" }); });

  
  (function () {
    var cont = $("#pvLista"); if (!cont) return;
    var h = puntosVisibles().map(function (p) { return "<li><b>" + esc(p.nombre) + " · " + esc(p.direccion) + "</b>" + (p.horario ? "<span>" + esc(p.horario) + "</span>" : "") + "</li>"; });
    CFG.municipios.forEach(function (m) {
      if (m.puntoSinDireccion && !CFG.puntosVenta.some(function (p) { return p.municipio === m.id; })) {
        var lugar = m.puntoSinDireccion.replace(/^el /i, "");   // sin botón: la página tiene un solo WhatsApp, el flotante
        h.push("<li class='pv-sin'><b>" + esc(m.nombre) + " · " + esc(lugar.charAt(0).toUpperCase() + lugar.slice(1)) + "</b><span>Escríbanos por WhatsApp y le damos la dirección.</span></li>");
      }
    });
    cont.insertAdjacentHTML("beforeend", h.join(""));
  })();

  (function () {
    var pv = puntosVisibles(), cont = $("#vfLista");
    if (!cont) return;
    if (!pv.length) { $("#ventaFisica").innerHTML = ""; return; }
    cont.innerHTML = pv.map(function (p) { return "<div class='vf'><b>" + esc(p.nombre) + (p.pendiente ? "<span class='pendiente'>PENDIENTE · EJEMPLO</span>" : "") + "</b><small>" + esc(p.direccion) + "</small>" + (p.horario ? "<small>" + esc(p.horario) + "</small>" : "") + "</div>"; }).join("");
  })();

  
  $$("[data-wa]").forEach(function (a) { a.href = wa(CFG.mensajes.libre); a.addEventListener("click", clicWA("consulta")); });
  $$("dialog").forEach(function (dlg) {
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    $$("[data-cerrar]", dlg).forEach(function (b) { b.addEventListener("click", function () { dlg.close(); }); });
  });

  
  // «Lista de invitados» (registro para cortesías): 2 pasos obligatorios (1 datos · 2 seguir a Dugoent).
  // El paso 2 es una DECLARACIÓN de la persona: Instagram no permite verificarlos desde la página (botón que abre el perfil + casilla «ya lo sigo»).
  var form = $("#formReg"), msg = $("#regMsg");
  var LOCAL = /^(localhost|127\.|\[::1\])/.test(location.hostname);                  // solo el servidor de pruebas; NUNCA ?revision
  var RX_RECEPTOR = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
  var registro = (function () {
    if (!form) return { revisar: function () {} };
    var paso = 1, tAbierto = Date.now(), enviando = false;
    var sigue = $("#regSigue"), atras = $("#regAtras"), enviar = $("#regEnviar");

    // Receptor: solo una aplicación web de Google Apps Script (https://script.google.com/macros/s/…/exec). Nada más se acepta.
    // En el servidor de pruebas (localhost / 127.x) se admite además ?form=/_mock/… (misma página, ruta local de prueba).
    var urlForm = CFG.participe && CFG.participe.formUrl || "";
    if (LOCAL) { var qf = new URLSearchParams(location.search).get("form"); if (qf && /^\/_mock\/[\w\-\/]*$/.test(qf)) urlForm = qf; }
    var receptorOk = RX_RECEPTOR.test(urlForm) || (LOCAL && /^\/_mock\//.test(urlForm));

    // Leer la respuesta del receptor (para reintentar «ocupado» y «limite»). SIN VERIFICAR contra el /exec real: un GET sí devuelve
    // «Access-Control-Allow-Origin: *», pero el POST no se probó sin guardar un registro de verdad. Por eso arranca en false (envío a ciegas,
    // como hasta ahora). Cuando se compruebe (ver el paso en el informe), se cambia a true y se sube el ?v= de app.js.
    var LEER_RESPUESTA = false;
    var qs = LOCAL ? new URLSearchParams(location.search) : null;
    var LEER = LEER_RESPUESTA || !!(qs && qs.get("cors") === "1");        // ?cors=1 solo en el servidor de pruebas
    var UNIDAD = (qs && +qs.get("espera")) || 1000;                       // ms por «segundo» de espera (?espera=20 acelera la prueba local)
    var ESPERAS = [2 * UNIDAD, 4 * UNIDAD, 8 * UNIDAD];

    // ¿Hay algún texto entre [CORCHETES] visible (marcador sin resolver)? En producción bloquea el registro.
    function marcadores() {
      var t = (document.body.textContent || "").replace(/\s+/g, " ");
      var m = t.match(/\[[^\]\s][^\]]*\]/g);
      return m || [];
    }
    var avisoMarcado = false;                                               // el aviso de privacidad tiene [marcadores] o no se pudo leer
    function disponible() { return LOCAL || (receptorOk && !!PART.igDugoentUrl && !avisoMarcado && !marcadores().length); }

    var sel = $("#regMun");
    CFG.municipios.forEach(function (m) { sel.add(new Option(m.nombre, m.id)); });
    sel.add(new Option("Otro municipio", "otro"));

    $("#igDugoent").href = PART.igDugoentUrl || "#";

    // La tarjeta se desplaza por dentro en pantallas bajas: esto deja a la vista el campo o el mensaje (nunca mueve la página).
    var scroller = $("#regScroll");
    function verEnTarjeta(el, margen) {
      if (!scroller || !el || scroller.scrollHeight <= scroller.clientHeight + 1) return;
      var r = el.getBoundingClientRect(), c = scroller.getBoundingClientRect(), m = margen || 10;
      if (r.bottom > c.bottom - m) scroller.scrollTop += r.bottom - c.bottom + m;
      else if (r.top < c.top + m) scroller.scrollTop -= c.top + m - r.top;
    }
    var error = function (t) { msg.textContent = t; msg.className = "msg error"; verEnTarjeta(msg, 8); };
    form.addEventListener("focusin", function (e) {
      var t = e.target; if (!t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      var obj = t.type === "checkbox" ? (t.closest("label") || t) : t;
      setTimeout(function () { verEnTarjeta(obj, 56); }, 60);       // otra vez cuando el teclado ya terminó de subir
      setTimeout(function () { verEnTarjeta(obj, 56); }, 350);
    });
    var limpiar = function () { msg.textContent = ""; msg.className = "msg"; };
    form.addEventListener("input", function () { if (msg.className.indexOf("error") > -1) limpiar(); });
    form.addEventListener("change", function () { if (msg.className.indexOf("error") > -1) limpiar(); });

    function cerrado() { return !!(PART.cierre && ahora() >= new Date(PART.cierre).getTime()); }
    function ocultarForm() { form.hidden = true; $("#pasos").hidden = true; $(".reg-sub").hidden = true; $("#regTit").hidden = true; if ($("#info")) $("#info").hidden = true; }
    function revisar() {
      if (cerrado()) { ocultarForm(); $("#regCerrado").hidden = false; return; }
      if (!disponible()) {                                   // todavía no se puede recibir: no se le pide nada a nadie
        ocultarForm(); var c = $("#regCerrado"); c.hidden = false;
        $(".listo-sello", c).textContent = "Registro próximamente";
        $(".listo-txt", c).textContent = "Pronto abrimos el registro de la lista de invitados. Mientras tanto, las boletas están a la venta.";
      }
    }

    function irPaso(n, mover) {
      paso = n;
      $$(".paso", form).forEach(function (f) { f.hidden = +f.getAttribute("data-paso") !== n; });
      $$("#pasos li").forEach(function (li) {
        var p = +li.getAttribute("data-p");
        li.classList.toggle("on", p === n); li.classList.toggle("hecho", p < n);
        if (p === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      atras.hidden = n === 1; sigue.hidden = n === 2; enviar.hidden = n !== 2;
      limpiar();
      if (mover) {
        var f = $(".paso:not([hidden]) a, .paso:not([hidden]) input", form);
        var tactil = window.matchMedia && matchMedia("(pointer:coarse)").matches;
        if (f && !(tactil && /^(text|tel|email)$/.test(f.type))) f.focus({ preventScroll: true });     // en celular no se abre el teclado solo
        else if (scroller) scroller.scrollTop = 0;
      }
    }

    function celularValido(v) {
      var n = String(v || "").replace(/\D/g, "");
      if (n.length === 12 && n.indexOf("57") === 0) n = n.slice(2);
      return /^3\d{9}$/.test(n) ? n : "";
    }
    function datos() { return Object.fromEntries(new FormData(form).entries()); }

    function validar(n) {
      var f = datos();
      if (n === 1) {
        if (!f.nombre || f.nombre.trim().length < 5 || f.nombre.trim().indexOf(" ") < 0) return "Escriba su nombre y apellido.";
        if (!celularValido(f.celular)) return "Revise el celular: 10 dígitos, empieza por 3.";
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((f.correo || "").trim())) return "Revise el correo electrónico.";
        if (!f.municipio) return "Escoja su municipio.";
        if (!f.mayor) return "Para registrarse debe ser mayor de 18 años y aceptar las condiciones.";
        if (!f.autoriza) return "Para registrarse necesitamos su autorización de datos.";
      }
      if (n === 2 && !f.sigue_dugoent) return "Siga a " + PART.igDugoent + " en Instagram y marque la casilla.";
      return "";
    }

    sigue.addEventListener("click", function () {
      var e = validar(paso); if (e) return error(e);
      irPaso(paso + 1, true);
    });
    atras.addEventListener("click", function () { irPaso(paso - 1, true); });

    // Compartir por WhatsApp (solo wa.me, con la etiqueta fija; no se usa navigator.share). Después del cierre el botón no aparece.
    var comp = $("#regComp"), compA = $("#regCompartir");
    var TEXTO_COMP = "Me registré gratis para La Rasca Salinera con Jhonny Rivera y Jhon Alex Castaño, este sábado 5 de diciembre en Zipaquirá. El registro cierra hoy a las 11:59 p. m.: https://rascasalinera.shop/?utm_source=whatsapp&utm_medium=referido&utm_content=ref-wa PULEP HYW650 · +18";
    function pintarComp() { if (comp) comp.hidden = cerrado(); }
    if (compA) {
      compA.href = "https://wa.me/?text=" + encodeURIComponent(TEXTO_COMP);
      compA.addEventListener("click", function (e) {
        if (cerrado()) { e.preventDefault(); pintarComp(); return; }
        emitir("lead", { tipo: "compartir", canal: "whatsapp" });
      });
      setInterval(pintarComp, 15000);
    }

    function terminar() {
      ocultarForm();
      pintarComp();
      $("#regListo").hidden = false;
      emitir("lead", { tipo: "registro", origen: "formulario" });
      try { $("#regListo").focus({ preventScroll: true }); } catch (e) {}
    }

    // Envío por POST (los datos personales NO viajan en la dirección). La respuesta de Google no se puede leer desde otra página (no-cors),
    // y el receptor responde igual haya o no un registro previo: nadie puede averiguar si un correo o celular ya está en la lista.
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (enviando) return;
      var f = datos();
      if (f.sitio) return;                                           // trampa de bots
      if (cerrado()) { revisar(); return; }
      for (var n = 1; n <= 2; n++) { var er = validar(n); if (er) { irPaso(n, true); return error(er); } }
      if (!disponible()) { revisar(); return; }
      var cuerpo = {
        evento: CFG.slug, nombre: f.nombre.trim(), celular: celularValido(f.celular), correo: f.correo.trim().toLowerCase(), municipio: f.municipio,
        motivo: (f.motivo || "").trim().slice(0, 500),
        mayor_18: "si", acepta_bases: "si", autoriza_datos: "si", novedades: f.novedades ? "si" : "no", sigue_dugoent: "si",
        autorizacion_version: "2026-12-04", politica: CFG.politicaUrl ? new URL(CFG.politicaUrl, location.href).href : "", origen: fuente, tms: String(Date.now() - tAbierto), sitio: "",
        utm_content: utm.utm_content || "", utm_source: utm.utm_source || "", utm_medium: utm.utm_medium || "", utm_campaign: utm.utm_campaign || ""
      };
      if (!urlForm) {                                                    // solo servidor de pruebas sin receptor: se simula
        if (LOCAL) { console.warn("[registro] sin receptor: se simula el envío (solo local).", cuerpo); terminar(); $(".listo-txt", $("#regListo")).insertAdjacentHTML("beforeend", " [Prueba local: no se guardó nada.]"); }
        return;
      }
      enviando = true; enviar.disabled = true; msg.className = "msg"; msg.textContent = "Enviando…";
      var libre = function () { enviando = false; enviar.disabled = false; };
      var finalizar = function (s) {
        libre();
        if (s === "ok") terminar();
        else if (s === "cerrado") { ocultarForm(); $("#regCerrado").hidden = false; }
        else if (s === "fallo") error("Hay mucha demanda y no pudimos guardar su registro. Intente de nuevo en un minuto.");
        else error("No pudimos enviar su registro. Revise su conexión e intente de nuevo.");
      };
      if (!LEER) {                                                      // modo seguro: se envía y se da por enviado (la respuesta no se lee)
        envioCiego(cuerpo).then(function () { finalizar("ok"); }, function () { finalizar("red"); });
        return;
      }
      intentar(cuerpo, 0).then(finalizar);
    });

    // Envío sin leer la respuesta (no-cors): el navegador no entrega lo que contesta Google, solo si la red falló.
    function envioCiego(cuerpo) {
      return fetch(urlForm, { method: "POST", mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer", body: new URLSearchParams(cuerpo) });
    }
    // Envío leyendo la respuesta (cors). «ocupado», «limite» y «error» se reintentan hasta 3 veces (2, 4 y 8 s) antes de avisarle a la persona.
    // Si la respuesta no se puede leer (CORS) se reenvía una vez a ciegas: el receptor descarta repetidos, así que no duplica.
    function intentar(cuerpo, k) {
      return fetch(urlForm, { method: "POST", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", body: new URLSearchParams(cuerpo) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var s = j && j.estado;
          if (s === "ok" || s === "cerrado") return s;
          if (k < ESPERAS.length) {
            msg.className = "msg"; msg.textContent = "Hay mucha demanda. Seguimos intentando…";
            return new Promise(function (res) { setTimeout(res, ESPERAS[k]); }).then(function () { return intentar(cuerpo, k + 1); });
          }
          return "fallo";
        }, function () {
          return envioCiego(cuerpo).then(function () { return "ok"; }, function () { return "red"; });
        });
    }

    function abrirBases() { var dlg = $("#dlgBases"); if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", ""); }
    $$("[data-bases]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); abrirBases(); });
    });
    if (location.hash === "#bases") abrirBases();

    if (CFG.politicaUrl && !/^[a-z]+:/i.test(CFG.politicaUrl)) {            // aviso propio de la web: se lee y se buscan marcadores
      fetch(CFG.politicaUrl, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
        var doc = new DOMParser().parseFromString(t, "text/html");
        if (/\[[^\]\s][^\]]*\]/.test((doc.body ? doc.body.textContent : "").replace(/\s+/g, " "))) { avisoMarcado = true; revisar(); }
      }).catch(function () { avisoMarcado = true; revisar(); });
    }
    irPaso(1, false);
    window.__regRevisar = revisar;
    setTimeout(revisar, 0);                                  // después de pintar los textos de la configuración
    return { revisar: revisar };
  })();

  // Sonido de fondo (la cuña, solo audio). Los navegadores no dejan sonar un audio antes de que la persona interactúe:
  // arranca con el primer toque, clic, tecla o desplazamiento. Los oyentes se quitan solo cuando el sonido de verdad
  // arrancó, así nunca se reproduce dos veces (un solo elemento <audio>). El botón lo silencia y lo vuelve a activar.
  (function () {
    var a = $("#cunaAudio"), b = $("#cunaSonido");
    if (!a || !b) return;
    var callado = false, yaSono = false, ultimo = 0;
    var eventos = ["pointerdown", "touchend", "click", "keydown", "wheel", "scroll"];
    function pintar() { var on = !a.paused; b.classList.toggle("on", on); b.textContent = on ? "Silenciar" : "Activar sonido"; b.setAttribute("aria-label", on ? "Silenciar el sonido de fondo" : "Activar el sonido de fondo"); }
    function quitar() { eventos.forEach(function (t) { window.removeEventListener(t, toque, true); }); }
    function intentar() {
      if (callado || !a.paused) return;
      var p = a.play();
      if (p && p.then) p.then(function () { yaSono = true; quitar(); pintar(); }, pintar);
      else { yaSono = !a.paused; if (yaSono) quitar(); pintar(); }
    }
    function toque(e) {
      if (yaSono || (e.target && e.target.nodeType === 1 && (e.target === b || b.contains(e.target)))) return;
      var t = Date.now(); if (t - ultimo < 400) return; ultimo = t;                 // el desplazamiento dispara muchos eventos
      intentar();
    }
    eventos.forEach(function (t) { window.addEventListener(t, toque, { capture: true, passive: true }); });
    b.addEventListener("click", function () {
      if (a.paused) { callado = false; intentar(); }
      else { callado = true; a.pause(); pintar(); }
    });
    a.addEventListener("play", pintar); a.addEventListener("pause", pintar);
    document.addEventListener("visibilitychange", function () { if (document.hidden) a.pause(); else if (yaSono && !callado) a.play().catch(function () {}); });
    pintar();
  })();

  // Pantalla fija: los artistas solo se muestran cuando sobra lugar de verdad (150 px o más); si no, ese lugar lo usa la tarjeta del formulario.
  // Teclado: si el navegador solo mueve la vista visual (iOS), el cuerpo se ajusta a lo que queda visible y se oculta lo que no es el formulario.
  (function () {
    var hero = $("#hero"), grid = $("#hero .hero-grid"), reg = $("#hero .reg"), franja = $("#hero .franja"), mq = window.matchMedia("(max-width:899px)"), pendiente = 0;
    if (!hero || !grid || !reg) return;
    function medir() {
      pendiente = 0;
      if (!mq.matches) { hero.classList.remove("con-duo", "medir"); return; }
      var st = cuerpo ? cuerpo.scrollTop : 0;                                  // medir no debe mover lo que la persona ya desplazó
      hero.classList.remove("con-duo"); hero.classList.add("medir");               // sin artistas y con la tarjeta a su alto natural
      var cs = getComputedStyle(grid), libre = grid.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - reg.offsetHeight;
      if (franja && franja.offsetHeight) libre -= franja.offsetHeight + 8;
      hero.classList.remove("medir");
      if (libre >= 150) hero.classList.add("con-duo");
      if (cuerpo) cuerpo.scrollTop = st;
      mas();
    }
    var cuerpo = $("#regScroll");
    function mas() { if (cuerpo) cuerpo.classList.toggle("con-mas", cuerpo.scrollHeight - cuerpo.clientHeight > 4 && cuerpo.scrollTop + cuerpo.clientHeight < cuerpo.scrollHeight - 4); }
    if (cuerpo) cuerpo.addEventListener("scroll", mas, { passive: true });
    function pedir() { if (!pendiente) pendiente = requestAnimationFrame(medir); }
    window.addEventListener("resize", pedir); window.addEventListener("orientationchange", pedir);
    if (mq.addEventListener) mq.addEventListener("change", pedir);
    if (window.MutationObserver) new MutationObserver(pedir).observe(reg, { childList: true, subtree: true, attributes: true, characterData: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pedir);
    window.addEventListener("load", pedir);
    medir();
    var vv = window.visualViewport;
    if (vv) {
      var ajustar = function () {
        var h = vv.height, tecl = window.innerHeight - h > 120 && h > 150;
        if (tecl) { d.style.setProperty("--vvh", Math.round(h) + "px"); d.style.setProperty("--vvt", Math.round(vv.offsetTop) + "px"); }
        else { d.style.removeProperty("--vvh"); d.style.removeProperty("--vvt"); }
        d.classList.toggle("teclado", tecl); pedir();
      };
      vv.addEventListener("resize", ajustar); vv.addEventListener("scroll", ajustar);
    }
  })();

  var intro = $("#intro"), introHecha = false;
  function cerrarIntro(rapido) {
    if (introHecha) return; introHecha = true;
    try { sessionStorage.setItem("intro", "1"); } catch (e) {}
    cancelAnimationFrame(rafPolvo);
    if (rapido) intro.style.transition = "transform .5s, opacity .3s .1s";
    intro.classList.add("fuera");
    setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 1000);
    comenzar();
  }
  var rafPolvo = 0;
  function polvo() {
    var c = $("#polvo"), x = c.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2), W, H, ps = [], n = innerWidth < 700 ? 38 : 70;
    function ajustar() { W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; }
    ajustar();
    for (var i = 0; i < n; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 2.2 + .6) * dpr, v: (Math.random() * .5 + .15) * dpr, a: Math.random() * .6 + .2, f: Math.random() * 6.28 });
    var t0 = performance.now();
    (function cuadro(t) {
      var s = (t - t0) / 1000; x.clearRect(0, 0, W, H);
      var halo = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .6);
      halo.addColorStop(0, "rgba(120,50,20," + Math.min(.55, s * .3) + ")"); halo.addColorStop(1, "rgba(8,2,3,0)");
      x.fillStyle = halo; x.fillRect(0, 0, W, H);
      ps.forEach(function (p) {
        p.y -= p.v; p.x += Math.sin(s + p.f) * .25 * dpr; if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        var a = p.a * (.6 + .4 * Math.sin(s * 2 + p.f)) * Math.min(1, s / 1.2);
        var g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, "rgba(255,226,140," + a + ")"); g.addColorStop(1, "rgba(235,193,125,0)");
        x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r * 5, 0, 6.28); x.fill();
      });
      rafPolvo = requestAnimationFrame(cuadro);
    })(t0);
    addEventListener("resize", ajustar);
  }

  
  var revelar = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("ya"); revelar.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach(function (e) { revelar.observe(e); });

  function comenzar() { d.classList.add("go");  }
  
  if ($("#fija") && $("#hero")) new IntersectionObserver(function (es) { $("#fija").classList.toggle("ver", !es[0].isIntersecting); }, { threshold: 0 }).observe($("#hero"));
  if ($("#cab")) addEventListener("scroll", function () { $("#cab").classList.toggle("fondo", scrollY > 30); }, { passive: true });

  emitir("visit", { pagina: location.pathname });
  emitir("source", { referrer: document.referrer ? new URL(document.referrer).hostname : "" });
  cargarDatos();
  setInterval(function () { if (!document.hidden) cargarDatos(); }, 120000);

  if (d.classList.contains("anim") && intro) {
    polvo();
    $("#saltar").addEventListener("click", function () { cerrarIntro(true); });
    intro.addEventListener("click", function () { cerrarIntro(true); });
    setTimeout(function () { cerrarIntro(false); }, 1600);
  } else { if (intro) intro.parentNode.removeChild(intro); comenzar(); }
  setTimeout(function () { if (!introHecha && intro && intro.parentNode) cerrarIntro(true); }, 3000);  
})();
