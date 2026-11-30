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

  /* ================= reloj y Black Friday =================
     La vigencia sale de CFG.blackFriday. El reloj es el del servidor (cabecera Date de data/disponibilidad.json) para que un celular con la hora mal puesta no muestre ni oculte el precio por error.
     En revisión: ?ahora=2026-12-01T10:00:00-05:00 simula otra fecha. */
  var BF = CFG.blackFriday || null, reloj = 0, relojFijo = false, bfEstado = false;
  if (REV) { var qa = new URLSearchParams(location.search).get("ahora"); if (qa && !isNaN(new Date(qa).getTime())) { reloj = new Date(qa).getTime() - Date.now(); relojFijo = true; } }
  function ahora() { return Date.now() + reloj; }
  function bfVigente() { if (!BF) return false; var t = ahora(); return t >= new Date(BF.desde).getTime() && t <= new Date(BF.hasta).getTime(); }
  function precioBF(loc) { return bfVigente() && BF.precios && BF.precios[loc.id] ? BF.precios[loc.id] : 0; }

  /* ================= 5 eventos ================= */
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
  /* conversion y revenue NO salen de esta página: la venta se cierra en WhatsApp. Quedan listas para quien registre la venta
     (por ejemplo una página de confirmación o la lectura de la hoja de ventas): GSEventos.conversion({localidad, boletas}); GSEventos.revenue({valor}) */
  window.GSEventos = {
    visit: function (x) { emitir("visit", x); }, lead: function (x) { emitir("lead", x); }, source: function (x) { emitir("source", x); },
    conversion: function (x) { emitir("conversion", x); },
    revenue: function (x) { emitir("revenue", Object.assign({ moneda: "COP" }, x || {})); }
  };

  /* ================= píxel (solo si hay ID y la persona acepta) ================= */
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

  /* ================= «Participe y gane»: oculto salvo autorización (CFG.sorteo.activo) ================= */
  if (CFG.sorteo && CFG.sorteo.activo) $$("[data-sorteo]").forEach(function (e) { e.hidden = false; });

  /* ================= Black Friday en pantalla (todo lo que lleva data-bf) ================= */
  function pintarBF() {
    var on = bfVigente(); bfEstado = on;
    d.classList.toggle("bf", on);
    $$("[data-bf]").forEach(function (e) { e.hidden = !on; });
    if (!on) return;
    $$("[data-bf-texto]").forEach(function (e) { e.textContent = BF.textoVigencia; });
    CFG.localidades.forEach(function (l) { var el = document.getElementById("bfp-" + l.id); if (el && BF.precios[l.id]) el.textContent = cop(BF.precios[l.id]); });
  }
  pintarBF();

  /* ================= textos desde la configuración ================= */
  $$("[data-cfg]").forEach(function (el) { var v = get(CFG, el.getAttribute("data-cfg")); if (v != null) el.textContent = v; });
  $("#linkPolitica").href = $("#linkPolitica2").href = CFG.politicaUrl || "#";
  if (CFG.basesUrl) { $("#linkBases").href = CFG.basesUrl; } else { $("#linkBases").hidden = true; $("#sepBases").hidden = true; }
  var L = CFG.lugar;
  $("#linkRuta").href = "https://www.google.com/maps/dir/?api=1&destination=" + L.lat + "," + L.lng;
  $("#linkWaze").href = "https://waze.com/ul?ll=" + L.lat + "," + L.lng + "&navigate=yes";

  $("#filas").innerHTML = CFG.horarios.map(function (h) { return "<div class='fila'><dt>" + esc(h.etiqueta) + "</dt><dd>" + esc(h.hora) + "</dd></div>"; }).join("");
  $("#notas").innerHTML = CFG.notas.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("");

  /* ================= WhatsApp ================= */
  function marca() { return "[web" + (utm.utm_content ? " · " + utm.utm_content : "") + "] "; }
  function wa(texto) { return "https://wa.me/" + CFG.whatsapp.numero + "?text=" + encodeURIComponent(marca() + texto); }
  function msgLoc(loc, bf) { return bf ? CFG.mensajes.bf.replace("{que}", loc.msg).replace("{precio}", cop(bf)) : CFG.mensajes[loc.grupo].replace("{que}", loc.msg); }
  function clicWA(producto) { return function () { emitir("lead", { tipo: "whatsapp", producto: producto }); }; }

  /* ================= datos de la boletería ================= */
  var DATOS = null;
  /* desde la fecha de `siguiente` (cambio de etapa) rige ese precio, sin esperar a que se regenere el JSON */
  function vigente(x) {
    if (x && x.siguiente && ahora() >= new Date(x.siguiente.desde).getTime()) return Object.assign({}, x, { precio_persona: x.siguiente.precio_persona, siguiente: null });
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
    if (DATOS) DATOS.localidades.forEach(function (l) { dat[l.id] = vigente(l); });
    cont.innerHTML = CFG.localidades.map(function (loc, i) {
      var x = dat[loc.id], bf = precioBF(loc), val = bf || (x && x.precio_persona);
      var precio = val ? "<b class='num'>" + cop(val) + "</b><small>por persona · servicio incluido</small>" +
        (bf ? "<small class='luego'>Black\u00a0Friday · " + esc(BF.textoVigencia.toLowerCase()) + "</small>"
          : (x.siguiente ? "<small class='luego num'>Desde el " + new Date(x.siguiente.desde).toLocaleDateString("es-CO", { timeZone: BOGOTA, day: "numeric", month: "long" }) + ": " + cop(x.siguiente.precio_persona) + "</small>" : ""))
        : "<b>Consulte</b><small>el precio por WhatsApp</small>";
      var barra = "";
      if (x && x.tipo === "palco") {
        var pct = x.palcos_total ? Math.round(x.palcos_libres / x.palcos_total * 100) : 0;
        barra = "<div class='barra'><div class='barra-pista'><div class='barra-relleno' data-w='" + pct + "'></div></div>" +
          "<div class='barra-txt'><span>" + (x.palcos_libres > 0 ? "Quedan <b class='num'>" + x.palcos_libres + "</b> palcos con lugar" : "<b>Palcos agotados</b>") + "</span><span class='num'>de " + x.palcos_total + "</span></div></div>";
      } else if (x) {
        barra = "<div class='barra'><span class='estado" + (x.disponible ? "" : " no") + "'>" + (x.disponible ? "Disponible" : "Agotado") + "</span></div>";
      } else { barra = "<div class='barra'><span class='estado no'>Cupo por confirmar</span></div>"; }
      return "<article class='loc rv" + (bf ? " bf" : "") + "' style='--c:" + loc.color + "'>" +
        (bf ? "<img class='bf-sello' src='assets/img/sticker-bf.webp' alt='Black Friday' width='120' height='57' loading='lazy'>" : "") +
        "<div class='loc-cab'><div class='loc-id'><h3>" + esc(loc.nombre) + "</h3><p class='sub2'>" + esc(loc.sub) + "</p></div><div class='precio'>" + precio + "</div></div>" +
        barra + "<a class='btn btn-oro btn-mini' data-loc='" + loc.id + "' target='_blank' rel='noopener' href='" + wa(msgLoc(loc, bf)) + "'>Comprar por WhatsApp</a></article>";
    }).join("");
    $$("a[data-loc]", cont).forEach(function (a) { a.addEventListener("click", clicWA(a.getAttribute("data-loc"))); });
    $$(".rv", cont).forEach(function (e) { revelar.observe(e); });
    requestAnimationFrame(function () { setTimeout(function () { $$(".barra-relleno", cont).forEach(function (b) { b.style.width = b.getAttribute("data-w") + "%"; }); }, 60); });
    $("#locActualizado").textContent = DATOS ? "Precios y cupos actualizados el " + etiquetaFecha(DATOS.generado) : "No pudimos leer los precios en este momento. Escríbanos por WhatsApp.";
  }
  function pintarOpciones() {
    var dat = {}; if (DATOS) DATOS.localidades.forEach(function (l) { dat[l.id] = vigente(l); });
    var grupos = { palco: "Palco · para 10 personas", vip: "VIP", general: "General" }, html = "", ult = "";
    CFG.localidades.forEach(function (loc) {
      if (loc.grupo !== ult) { html += "<p class='opc-grupo'>" + grupos[loc.grupo] + "</p>"; ult = loc.grupo; }
      var x = dat[loc.id], bf = precioBF(loc), val = bf || (x ? x.precio_persona : 0);
      html += "<a class='opc' data-loc='" + loc.id + "' target='_blank' rel='noopener' href='" + wa(msgLoc(loc, bf)) + "'><span><b>" + esc(loc.nombre) + "</b><small>" + esc(loc.sub) + (bf ? " · Black\u00a0Friday" : "") + "</small></span><span><em class='num'>" + (val ? cop(val) : "") + "</em><span class='ir'>→</span></span></a>";
    });
    $("#opcLista").innerHTML = html;
    $$("#opcLista a").forEach(function (a) { a.addEventListener("click", clicWA(a.getAttribute("data-loc"))); });
  }
  $("#opcLibre").href = wa(CFG.mensajes.libre);
  $("#opcLibre").addEventListener("click", clicWA("consulta"));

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
      .then(function () { pintarBF(); pintarLocalidades(); pintarOpciones(); iniciarCuenta(); });
  }

  /* ================= cuenta regresiva ================= */
  var cuentaTimer = 0, objetivo = null;
  function iniciarCuenta() {
    var cambio = (DATOS && DATOS.etapa && DATOS.etapa.proximo_cambio) || CFG.cuenta.respaldoCambioEtapa;
    claveVista = claveEstado();
    var t0 = ahora(), tCambio = new Date(cambio).getTime(), tEvento = new Date(CFG.fecha).getTime();
    var alCambio = tCambio > t0, bfOn = bfVigente();
    objetivo = bfOn ? new Date(BF.hasta).getTime() : (alCambio ? tCambio : tEvento);
    var fechaCambio = new Date(tCambio).toLocaleDateString("es-CO", { timeZone: BOGOTA, weekday: "long", day: "numeric", month: "long" });
    if (bfOn) {
      var finBF = new Date(BF.hasta).toLocaleDateString("es-CO", { timeZone: BOGOTA, weekday: "long", day: "numeric", month: "long" }).replace(",", "");
      $("#cuentaEb").textContent = "Black\u00a0Friday";
      $("#cuentaTitulo").textContent = "Black\u00a0Friday termina el " + finBF;
      $("#cuentaSub").textContent = "VIP y Platino con precio de Black\u00a0Friday hasta las 11:59 p.\u00a0m." + (alCambio ? " Los palcos suben el " + fechaCambio.replace(",", "") + "." : "");
      $("#cuentaPie").textContent = "Cuenta regresiva hasta el fin de Black\u00a0Friday.";
    } else if (alCambio) {
      $("#cuentaEb").textContent = "Cambio de etapa";
      $("#cuentaTitulo").textContent = "El " + fechaCambio.replace(/^[^,]*,\s*/, "") + " sube el precio";
      $("#cuentaSub").textContent = "Hoy rigen los precios de la " + ((DATOS && DATOS.etapa && DATOS.etapa.nombre) || "etapa vigente").toLowerCase() + ". A partir del " + fechaCambio + ", precio full.";
      $("#cuentaPie").textContent = "Cuenta regresiva hasta el cambio de etapa.";
    } else {
      $("#cuentaEb").textContent = "Falta poco";
      $("#cuentaTitulo").textContent = "La Rasca Salinera empieza en";
      $("#cuentaSub").textContent = "Las puertas abren el " + CFG.fechaTexto.toLowerCase() + " a las 5:00 p. m.";
      $("#cuentaPie").textContent = "";
    }
    clearInterval(cuentaTimer); tic(); cuentaTimer = setInterval(tic, 1000);
  }
  function tic() {
    if (claveVista !== claveEstado()) { pintarBF(); pintarLocalidades(); pintarOpciones(); iniciarCuenta(); return; }   /* Black Friday empezó o terminó con la página abierta */
    if (document.hidden && cuentaTimer) return;
    var r = Math.max(0, objetivo - ahora()), s = Math.floor(r / 1000);
    var dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60, z = function (n) { return (n < 10 ? "0" : "") + n; };
    $("#cD").textContent = z(dd); $("#cH").textContent = z(hh); $("#cM").textContent = z(mm); $("#cS").textContent = z(ss);
  }

  /* ================= mapa de la Sabana (js/mapa-sabana.js) =================
     Aquí solo quedan las piezas compartidas: puntos visibles, el cargador de Leaflet (mapa de detalle, se carga al elegir
     un municipio con puntos de venta) y los helpers. El mapa ilustrado vive en js/mapa-sabana.js. */
  function puntosVisibles() { return CFG.puntosVenta.filter(function (p) { return REV || !p.pendiente; }); }
  var leafletEstado = 0, leafletCola = [];                     /* 0 sin pedir · 1 cargando · 2 listo · 3 falló */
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
  window.GS = { CFG: CFG, REV: REV, $: $, $$: $$, esc: esc, wa: wa, emitir: emitir, puntosVisibles: puntosVisibles, cargarLeaflet: cargarLeaflet, utm: utm };

  /* cómo llegar a la sede: enlaces bajo el mapa */
  $("#linkRuta").addEventListener("click", function () { emitir("lead", { tipo: "como_llegar", destino: "evento", origen: "mapa" }); });
  $("#linkWaze").addEventListener("click", function () { emitir("lead", { tipo: "waze", destino: "evento", origen: "mapa" }); });

  /* puntos de venta en la lista de «Cuándo y dónde» */
  (function () {
    var pv = puntosVisibles(), cont = $("#vfLista");
    if (!pv.length) { $("#ventaFisica").innerHTML = ""; return; }
    cont.innerHTML = pv.map(function (p) { return "<div class='vf'><b>" + esc(p.nombre) + (p.pendiente ? "<span class='pendiente'>PENDIENTE · EJEMPLO</span>" : "") + "</b><small>" + esc(p.direccion) + "</small>" + (p.horario ? "<small>" + esc(p.horario) + "</small>" : "") + "</div>"; }).join("");
  })();

  /* ================= WhatsApp directo (hero, bloque final y barra fija) y combos con bus ================= */
  $$("[data-wa]").forEach(function (a) { a.href = wa(CFG.mensajes.libre); a.addEventListener("click", clicWA("consulta")); });
  (function () {
    var cb = $("#comboBtns"); if (!cb) return;
    cb.innerHTML = CFG.municipios.filter(function (m) { return m.combo; }).map(function (m) {
      return "<a class='btn btn-oro btn-mini' data-mun='" + m.id + "' target='_blank' rel='noopener' href='" + wa(CFG.mensajes.combo.replace("{municipio}", m.nombre)) + "'>Desde " + esc(m.nombre) + "</a>";
    }).join("");
    $$("a[data-mun]", cb).forEach(function (a) { a.addEventListener("click", function () { emitir("lead", { tipo: "whatsapp", producto: "combo", origen: "boletas", municipio: a.getAttribute("data-mun") }); }); });
  })();

  /* ================= diálogos ================= */
  $$("[data-abrir]").forEach(function (b) {
    b.addEventListener("click", function () {
      var dlg = document.getElementById(b.getAttribute("data-abrir"));
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    });
  });
  $$("dialog").forEach(function (dlg) {
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    $$("[data-cerrar]", dlg).forEach(function (b) { b.addEventListener("click", function () { dlg.close(); }); });
  });

  /* ================= registro «Participe y gane» ================= */
  var form = $("#formReg"), msg = $("#regMsg");
  if (form) form.addEventListener("input", function () { if (msg.className.indexOf("error") > -1) { msg.textContent = ""; msg.className = "msg"; } });
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = Object.fromEntries(new FormData(form).entries());
    var error = function (t) { msg.textContent = t; msg.className = "msg error"; };
    if (f.sitio) return;                                           /* trampa para bots */
    if (!f.nombre || f.nombre.trim().length < 5 || f.nombre.trim().indexOf(" ") < 0) return error("Escriba su nombre y apellido.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((f.correo || "").trim())) return error("Revise el correo electrónico.");
    if (!/^\+?\d[\d\s-]{8,14}$/.test((f.celular || "").trim())) return error("Revise el celular: 10 dígitos.");
    if (!f.mayor) return error("La participación es solo para mayores de 18 años.");
    if (!f.autoriza) return error("Para participar necesitamos su autorización de datos.");
    var cuerpo = { evento: CFG.slug, nombre: f.nombre.trim(), correo: f.correo.trim().toLowerCase(), celular: f.celular.replace(/[^\d+]/g, ""), instagram: (f.instagram || "").trim(),
      autoriza_datos: "si", novedades: f.novedades ? "si" : "no", mayor_18: "si", origen: fuente, politica: CFG.politicaUrl, texto_autorizacion: $("#legalTxt").textContent.trim().slice(0, 900) };
    var boton = $("#regEnviar"); boton.disabled = true; msg.className = "msg"; msg.textContent = "Enviando…";
    var listo = function () {
      emitir("lead", { tipo: "registro" });
      $("#regCampos").hidden = true; boton.hidden = true; msg.className = "msg";
      msg.textContent = "Listo, quedó registrado. Le escribiremos al correo o al WhatsApp que nos dejó si resulta ganador. Gracias por participar.";
    };
    if (!CFG.formUrl) {
      if (REV) { console.warn("[registro] formUrl vacío (PENDIENTE). Modo revisión: se simula el envío.", cuerpo); setTimeout(function () { listo(); msg.textContent += " [Revisión: el formulario aún no está conectado; no se guardó nada.]"; }, 400); return; }
      boton.disabled = false; return error("Por ahora no podemos recibir registros desde esta página. Escríbanos por WhatsApp al " + CFG.whatsapp.visible + ".");
    }
    fetch(CFG.formUrl, { method: "POST", mode: "no-cors", body: new URLSearchParams(cuerpo) })
      .then(listo).catch(function () { boton.disabled = false; error("No pudimos enviar su registro. Intente de nuevo en un momento."); });
  });

  /* ================= intro animada ================= */
  var intro = $("#intro"), introHecha = false;
  function cerrarIntro(rapido) {
    if (introHecha) return; introHecha = true;
    try { sessionStorage.setItem("intro", "1"); } catch (e) {}
    cancelAnimationFrame(rafPolvo);
    if (rapido) intro.style.transition = "transform .5s, opacity .3s .1s";
    intro.classList.add("fuera");
    setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 1700);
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

  /* ================= arranque ================= */
  var revelar = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("ya"); revelar.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach(function (e) { revelar.observe(e); });

  function comenzar() { d.classList.add("go"); /* la intro terminó: entran los recortes del hero. El mapa ya está pintado; Leaflet solo se pide al elegir un municipio */ }
  /* barra fija de compra: aparece cuando los botones del hero salen de pantalla */
  new IntersectionObserver(function (es) { $("#fija").classList.toggle("ver", !es[0].isIntersecting); }, { threshold: 0 }).observe($("#ctas"));
  addEventListener("scroll", function () { $("#cab").classList.toggle("fondo", scrollY > 30); }, { passive: true });

  emitir("visit", { pagina: location.pathname });
  emitir("source", { referrer: document.referrer ? new URL(document.referrer).hostname : "" });
  cargarDatos();
  setInterval(function () { if (!document.hidden) cargarDatos(); }, 120000);

  if (d.classList.contains("anim") && intro) {
    polvo();
    $("#saltar").addEventListener("click", function () { cerrarIntro(true); });
    intro.addEventListener("click", function () { cerrarIntro(true); });
    setTimeout(function () { cerrarIntro(false); }, 3600);
  } else { if (intro) intro.parentNode.removeChild(intro); comenzar(); }
  setTimeout(function () { if (!introHecha && intro && intro.parentNode) cerrarIntro(true); }, 5500);  /* respaldo: nunca se queda trabada */
})();
