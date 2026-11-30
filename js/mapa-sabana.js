(function () {
  "use strict";
  var GS = window.GS, G = window.SABANA_GEO;
  if (!GS || !G) return;
  var CFG = GS.CFG, REV = GS.REV, $ = GS.$, $$ = GS.$$, esc = GS.esc;
  var P = G.proj, W = G.w, H = G.h;
  var reducido = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
  var MUN = {}; CFG.municipios.forEach(function (m) { MUN[m.id] = m; });

  /* ---------- proyección (la misma de tools/generar_sabana.py) ---------- */
  function proy(lat, lng) {
    var kx = 111.32 * Math.cos(P.lat0 * Math.PI / 180), ky = 110.57, x = (lng - P.lng0) * kx, y = (P.lat0 - lat) * ky;
    var u = x * Math.cos(P.rot) - y * Math.sin(P.rot), v = x * Math.sin(P.rot) + y * Math.cos(P.rot);
    return [P.ox + u * P.s, P.oy + v * P.sq * P.s];
  }
  function f(n) { return Math.round(n * 10) / 10; }
  function pt(v, dz) { return f(v[0]) + "," + f(v[1] - (dz || 0)); }
  function mezcla(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), o = 0, i, c;
    for (i = 16; i >= 0; i -= 8) { c = Math.round(((x >> i) & 255) * (1 - t) + ((y >> i) & 255) * t); o = o * 256 + c; }
    return "#" + ("000000" + o.toString(16)).slice(-6);
  }

  /* ---------- colores de las caras superiores: [base, resaltado] ---------- */
  var M1 = ["#5C1623", "#8A3A1E"], M2 = ["#6A1B28", "#93401F"], T1 = ["#702A15", "#9C5A1E"], T2 = ["#7C3315", "#A5621F"];
  var COL = { zipaquira: ["#A97414", "#D9A21F"], cogua: M1, nemocon: T1, gachancipa: M2, tocancipa: T2, sopo: M1, cajica: T1, chia: M2, tabio: M1, tenjo: T2, cota: M2 };
  /* ajuste fino del ícono y del rótulo por municipio: [dx, dy del ícono, escala, dx, dy del rótulo] */
  var AJ = {
    zipaquira: [-40, -8, 2.2, 8, 8], cogua: [96, -2, 1.7, 0, 8], nemocon: [-14, 2, 1.7, -34, 8], gachancipa: [2, 0, 1.55, 16, 10],
    tocancipa: [-4, 6, 1.6, -8, 8], sopo: [4, 2, 1.7, 0, 8], cajica: [0, -2, 1.6, 0, 8], chia: [-4, 2, 1.7, 0, 8],
    tabio: [0, 0, 1.65, 0, 8], tenjo: [-6, 8, 1.7, 0, 8], cota: [0, -2, 1.5, 0, 8]
  };
  /* densidad de edificios y árboles por municipio: [edificios, árboles] */
  var DENS = { zipaquira: [16, 4], cogua: [3, 12], nemocon: [6, 6], gachancipa: [5, 6], tocancipa: [8, 4], sopo: [9, 6], cajica: [11, 4], chia: [15, 4], tabio: [6, 10], tenjo: [4, 13], cota: [9, 6] };


  /* ---------- piezas isométricas para los íconos (base = (0,0), crece hacia arriba) ---------- */
  function at(c) { return c.charAt(0) === "#" ? 'fill="' + c + '"' : 'class="' + c + '"'; }
  function bx(cx, cy, a, b, h, k) {                       /* caja: centro de la huella (cx,cy), medios lados a (derecha) y b (izquierda). k = clases o colores #hex */
    var x = cx - (a - b), y = cy - (a + b) / 2, v0 = [x, y], v1 = [x + 2 * a, y + a], v3 = [x - 2 * b, y + b], v2 = [x + 2 * a - 2 * b, y + a + b];
    return '<path ' + at(k[1]) + ' d="M' + pt(v3) + 'L' + pt(v2) + 'L' + pt(v2, h) + 'L' + pt(v3, h) + 'z"/>' +
      '<path ' + at(k[2]) + ' d="M' + pt(v2) + 'L' + pt(v1) + 'L' + pt(v1, h) + 'L' + pt(v2, h) + 'z"/>' +
      '<path ' + at(k[0]) + ' d="M' + pt(v0, h) + 'L' + pt(v1, h) + 'L' + pt(v2, h) + 'L' + pt(v3, h) + 'z"/>';
  }
  function pir(cx, cy, a, b, h0, h1, k) {                  /* techo en pirámide sobre una caja de altura h0 */
    var x = cx - (a - b), y = cy - (a + b) / 2, v1 = [x + 2 * a, y + a], v3 = [x - 2 * b, y + b], v2 = [x + 2 * a - 2 * b, y + a + b], A = [cx, cy - h1];
    return '<path class="' + k[0] + '" d="M' + pt(v3, h0) + 'L' + pt(v2, h0) + 'L' + pt(A) + 'z"/><path class="' + k[1] + '" d="M' + pt(v2, h0) + 'L' + pt(v1, h0) + 'L' + pt(A) + 'z"/>';
  }
  function cil(cx, cy, r, h, k) {                          /* cilindro: lado claro + mitad oscura + tapa */
    var ry = r / 2;
    return '<path class="' + k[0] + '" d="M' + (cx - r) + ',' + cy + 'L' + (cx - r) + ',' + (cy - h) + 'L' + (cx + r) + ',' + (cy - h) + 'L' + (cx + r) + ',' + cy + 'A' + r + ',' + ry + ' 0 0 1 ' + (cx - r) + ',' + cy + 'z"/>' +
      '<path class="' + k[1] + '" d="M' + cx + ',' + (cy + ry) + 'L' + cx + ',' + (cy - h + ry) + 'L' + (cx + r) + ',' + (cy - h) + 'L' + (cx + r) + ',' + cy + 'A' + r + ',' + ry + ' 0 0 1 ' + cx + ',' + (cy + ry) + 'z"/>' +
      '<ellipse class="' + k[2] + '" cx="' + cx + '" cy="' + (cy - h) + '" rx="' + r + '" ry="' + ry + '"/>';
  }
  function arbol(x, y, s) {
    s = s || 1;
    return '<path class="k3" d="M' + (x - 1.2 * s) + ',' + y + 'v' + (-7 * s) + 'h' + (2.4 * s) + 'v' + (7 * s) + 'z"/><circle class="k2" cx="' + x + '" cy="' + (y - 11 * s) + '" r="' + (6.5 * s) + '"/><circle class="k1" cx="' + (x - 2 * s) + '" cy="' + (y - 13 * s) + '" r="' + (3 * s) + '"/>';
  }
  function cristal(cx, cy, w, h) {
    return '<path class="kc" d="M' + (cx - w) + ',' + cy + 'L' + (cx - w) + ',' + (cy - h) + 'L' + cx + ',' + (cy - h - w * 1.15) + 'L' + cx + ',' + (cy + w * .35) + 'z"/>' +
      '<path class="kcd" d="M' + cx + ',' + (cy + w * .35) + 'L' + cx + ',' + (cy - h - w * 1.15) + 'L' + (cx + w) + ',' + (cy - h) + 'L' + (cx + w) + ',' + cy + 'z"/>' +
      '<path class="k4" d="M' + (cx - w * .55) + ',' + (cy - h * .2) + 'L' + (cx - w * .55) + ',' + (cy - h * .85) + 'l' + (w * .25) + ',' + (-w * .2) + 'l0,' + (h * .9) + 'z" opacity=".55"/>';
  }
  var L1 = ["k1", "k2", "k3"], C1 = ["kc", "kcd", "kcr"], BG = ["bg1", "bg2", "bg3"];
  var ICO = {
    zipaquira: function () {                              /* Catedral de Sal: la montaña, la boca de la mina y la cruz iluminada */
      return '<circle class="halo" cx="0" cy="-30" r="44"/>' +
        '<path class="k2" d="M-38,0L-2,-46L3,0z"/><path class="k3" d="M3,0L-2,-46L40,0z"/><path class="k1" d="M-38,0L-2,-46L-12,-18L-24,-8z" opacity=".5"/>' +
        '<path class="kd" d="M-9,0V-11A9,9 0 0 1 9,-11V0z"/><path class="kg" d="M-5,0V-10A5,5 0 0 1 5,-10V0z" opacity=".9"/>' +
        '<path class="kg" d="M-2.2,-18V-64h4.4V-18z"/><path class="kg" d="M-11,-52v-4.6h22v4.6z"/><path class="k4" d="M-0.8,-20V-62h1.6V-20z"/>' +
        '<path class="kc" d="M-42,4l-4,-7l4,-5l4,5zM-27,6l-3,-5l3,-4l3,4zM37,4l-4,-6l4,-5l4,5z"/>';
    },
    cajica: function () {                                 /* iglesia del parque con su campanario */
      return bx(5, -5, 8, 6, 13, L1) + pir(5, -5, 8, 6, 13, 23, L1) + bx(-11, -3, 4, 4, 28, L1) + pir(-11, -3, 4, 4, 28, 42, L1) +
        '<path class="kg" d="M-11.8,-43v-9h1.6v9zM-14,-48.5h6v1.6h-6z"/><path class="kd" d="M-14,0v-7a2.6,2.6 0 0 1 5.2,0v3.5z" opacity=".8"/>';
    },
    chia: function () {                                   /* la luna de Chía */
      return '<circle class="halo" cx="0" cy="-40" r="34"/>' + bx(0, -4, 7, 7, 7, L1) +
        '<circle class="kc" cx="0" cy="-34" r="19" mask="url(#lunaM)"/><circle class="k4" cx="-8" cy="-28" r="1.8" opacity=".9"/>';
    },
    sopo: function () {                                   /* lácteos: silos y planta */
      return bx(4, 4, 12, 5, 9, L1) + cil(-10, -3, 7.5, 26, L1) + cil(8, -5, 6.5, 20, L1) + '<path class="kg" d="M-17.5,-17h15v2.6h-15z" opacity=".8"/>';
    },
    tocancipa: function () {                              /* el autódromo: pista, bandera y tribuna */
      return '<ellipse cx="0" cy="-3" rx="37" ry="16" fill="#2A0A0C"/><ellipse cx="0" cy="-3" rx="26" ry="9" style="fill:var(--c)"/>' +
        '<ellipse cx="0" cy="-3" rx="31.5" ry="12.5" fill="none" stroke="#F8C000" stroke-width="1.6" stroke-dasharray="5 4"/>' +
        bx(-28, -14, 2.4, 9, 6, L1) + '<path class="kc" d="M24,-2V-34"  stroke="#E5C8B6" stroke-width="1.6" fill="none"/><path class="kg" d="M24,-34h14v9h-14z"/><path class="kd" d="M24,-34h7v4.5h-7zM31,-29.5h7v4.5h-7z"/>';
    },
    gachancipa: function () {                             /* casa de campo */
      return bx(0, -3, 9, 7, 10, L1) + pir(0, -3, 9, 7, 10, 25, L1) + '<path class="kd" d="M-9,-4v-8h5v9z" opacity=".75"/>' + arbol(-26, 2, .9) + arbol(24, 3, .75);
    },
    cogua: function () {                                  /* páramo, pinos y embalse */
      return '<path class="k2" d="M-34,0L-8,-42L6,0z"/><path class="k3" d="M6,0L-8,-42L22,0z"/><path class="k2" d="M2,0L16,-26L34,0z"/><path class="k3" d="M10,0L16,-26L34,0z" opacity=".8"/>' +
        '<path class="k4" d="M-8,-42L-3,-32L-8,-35L-12,-30z" opacity=".8"/><ellipse class="kcd" cx="-2" cy="6" rx="16" ry="5.5"/><ellipse class="kg" cx="-2" cy="5.5" rx="11" ry="3.2" opacity=".55"/>' +
        '<path class="k1" d="M-30,2l4,-16l4,16z"/><path class="k1" d="M26,5l3.5,-14l3.5,14z"/>';
    },
    nemocon: function () {                                /* mina de sal: cristales */
      return '<circle class="halo" cx="2" cy="-18" r="34"/>' + cristal(-12, 3, 6.5, 16) + cristal(5, 5, 9, 30) + cristal(19, 0, 5, 11) + cristal(-24, 6, 4, 7);
    },
    tabio: function () {                                  /* termales */
      return '<ellipse class="kcr" cx="0" cy="0" rx="25" ry="11.5"/><ellipse class="kcd" cx="0" cy="-2" rx="25" ry="11.5"/><ellipse class="kg" cx="0" cy="-3" rx="19" ry="8" opacity=".92"/><ellipse class="k4" cx="-6" cy="-5" rx="7" ry="2.2" opacity=".6"/>' +
        '<path d="M-7,-8c-5,-7 5,-11 0,-19c-4,-6 3,-9 1,-14M5,-9c-5,-7 5,-11 0,-18c-4,-5 3,-9 1,-13" fill="none" stroke="#FFF1B8" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>';
    },
    tenjo: function () {                                  /* hacienda: cultivos y establo */
      return '<path class="k3" d="M10,-12L36,0L10,12L-16,0z" opacity=".55"/><path class="kg" d="M1,-8L25,4M9,-12L33,0M-5,-4L19,8" stroke="#F8C000" stroke-width="2" opacity=".8"/>' +
        bx(-14, -4, 7, 6, 9, L1) + pir(-14, -4, 7, 6, 9, 20, L1) + arbol(24, -2, .8);
    },
    cota: function () {                                   /* invernadero y flores */
      return bx(0, -4, 11, 6, 9, ["kc", "kcd", "kcr"]) + pir(0, -4, 11, 6, 9, 20, ["kc", "kcd"]) + '<path class="k4" d="M-8,-9L2,-16" stroke="#FFF1B8" stroke-width="1.4" opacity=".7"/>' +
        '<circle class="kg" cx="-18" cy="7" r="2.4"/><circle class="k3" cx="-10" cy="10" r="2.4"/><circle class="kg" cx="0" cy="12" r="2.4"/><circle class="k2" cx="10" cy="10" r="2.4"/><circle class="kg" cx="19" cy="7" r="2.4"/>';
    }
  };
  var PIN_EVENTO = '<path class="pin-e" d="M0,0C-4,-11 -16,-19 -16,-32A16,16 0 1 1 16,-32C16,-19 4,-11 0,0z"/><circle cx="0" cy="-32" r="6.5" fill="#2A0A0C"/>';
  var PIN_VENTA = '<path class="pin-v" d="M0,0C-3,-8 -11,-14 -11,-23A11,11 0 1 1 11,-23C11,-14 3,-8 0,0z"/><circle cx="0" cy="-23" r="4.2" fill="#2A0A0C"/>';

  /* ---------- geometría por municipio ---------- */
  function datosCelda(id) {
    var g = G.mun[id], p = g.p, n = p.length / 2, pts = [], i, cx = 0, cy = 0;
    for (i = 0; i < n; i++) { pts.push([p[2 * i], p[2 * i + 1]]); cx += p[2 * i]; cy += p[2 * i + 1]; }
    cx /= n; cy /= n;
    var lados = [];
    for (i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], nx = dy, ny = -dx, mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
      if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
      if (ny > 0.15 * Math.hypot(nx, ny)) lados.push({ a: a, b: b, izq: nx < 0 });
    }
    return { id: id, pts: pts, z: g.z, cx: cx, cy: cy, lados: lados };
  }
  function dentro(x, y, pts) {
    var d = false, i, j;
    for (i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      if (((pts[i][1] > y) !== (pts[j][1] > y)) && (x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0])) d = !d;
    }
    return d;
  }
  var CELDAS = {}, ORDEN = [];
  Object.keys(G.mun).forEach(function (id) {
    var c = datosCelda(id), m = MUN[id], aj = AJ[id] || [0, 0, 1, 0, 6];
    var q = m ? proy(m.lat, m.lng) : [c.cx, c.cy];
    var ax = .55 * q[0] + .45 * c.cx, ay = .55 * q[1] + .45 * c.cy;
    if (!dentro(ax, ay, c.pts)) { ax = c.cx; ay = c.cy; }
    c.ax = ax + aj[0]; c.ay = ay + aj[1]; c.esc = aj[2]; c.ex = aj[3]; c.ey = aj[4];
    CELDAS[id] = c; ORDEN.push(c);
  });
  ORDEN.sort(function (a, b) { return a.cy - b.cy; });

  /* ---------- edificios y árboles de relleno (determinista) ---------- */
  function rng(sem) {
    var a = 0, i; for (i = 0; i < sem.length; i++) a = (a * 31 + sem.charCodeAt(i)) >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function relleno(c, col, pvq, ev) {
    var d = DENS[c.id] || [6, 4], r = rng(c.id), xs = c.pts.map(function (p) { return p[0]; }), ys = c.pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var evita = [[c.ax - 36 * c.esc, c.ay - 14, c.ax + 36 * c.esc, c.ay + 26], [c.ax + c.ex - 80, c.ay + c.ey - 12, c.ax + c.ex + 80, c.ay + c.ey + 56]];
    pvq.forEach(function (q) { evita.push([q[0] - 22, q[1] - 26, q[0] + 22, q[1] + 10]); });
    if (ev) evita.push([ev[0] - 34, ev[1] - 64, ev[0] + 210, ev[1] + 18]);
    var items = [], intentos = 0;
    function libre(x, y, m) {
      var k;
      if (!dentro(x, y, c.pts) || !dentro(x - m, y, c.pts) || !dentro(x + m, y, c.pts) || !dentro(x, y + m * .6, c.pts) || !dentro(x, y - m * .6, c.pts)) return false;
      for (k = 0; k < evita.length; k++) { var e = evita[k]; if (x > e[0] - m && x < e[2] + m && y > e[1] - m && y < e[3] + m) return false; }
      for (k = 0; k < items.length; k++) { if (Math.abs(items[k].x - x) < items[k].m + m + 4 && Math.abs(items[k].y - y) < (items[k].m + m) * .55 + 3) return false; }
      return true;
    }
    var b1 = d[0], t1 = d[1];
    while ((b1 > 0 || t1 > 0) && intentos++ < 600) {
      var x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), esB = b1 > 0 && (t1 === 0 || r() < .6), m = esB ? 24 : 11;
      var a = 4 + r() * 4.5, bb = 4 + r() * 4.5, h = 6 + r() * 15, t = r();
      if (!libre(x, y, m)) continue;
      items.push({ x: x, y: y, m: m, b: esB, a: a, bb: bb, h: h, t: t });
      if (esB) b1--; else t1--;
    }
    items.sort(function (p, q) { return p.y - q.y; });
    var tope = mezcla(col[0], "#EBC17D", .36), izq = mezcla(col[0], "#EBC17D", .17), der = mezcla(col[0], "#000000", .28), hoja = mezcla(col[0], "#D79A2B", .55), hoja2 = mezcla(col[0], "#FFF1B8", .42);
    var o = '<g class="relleno">';
    items.forEach(function (it) {
      var y = it.y - c.z;
      if (it.b) o += bx(it.x, y, it.a, it.bb, it.h, [tope, izq, der]);
      else o += '<ellipse cx="' + f(it.x) + '" cy="' + f(y + 1) + '" rx="8" ry="3" fill="#000" opacity=".35"/><circle cx="' + f(it.x) + '" cy="' + f(y - 8) + '" r="' + f(7 + it.t * 3) + '" fill="' + hoja + '"/><circle cx="' + f(it.x - 2.4) + '" cy="' + f(y - 10.5) + '" r="3.4" fill="' + hoja2 + '" opacity=".7"/>';
    });
    return o + '</g>';
  }

  /* ---------- puntos de venta visibles por municipio ---------- */
  function porMunicipio() {
    var o = {}; GS.puntosVisibles().forEach(function (p) { (o[p.municipio] = o[p.municipio] || []).push(p); }); return o;
  }

  /* ---------- dibujo de la escena ---------- */
  var escena = $("#escena"), ZIP = CELDAS.zipaquira, Lg = CFG.lugar;
  function dPoli(pts, dz) { return "M" + pts.map(function (p) { return pt(p, dz); }).join("L") + "z"; }
  function dLados(c) { return c.lados.map(function (l) { return "M" + pt(l.a) + "L" + pt(l.b) + "L" + pt(l.b, c.z) + "L" + pt(l.a, c.z) + "z"; }).join(""); }
  var nang = (function () { var a = proy(4.9, -74.02), b = proy(5.0, -74.02); return Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI; })();

  function construir(PV) {
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs>' +
      '<radialGradient id="gFondo" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#3C0C16"/><stop offset=".62" stop-color="#220912"/><stop offset="1" stop-color="#130508"/></radialGradient>' +
      '<radialGradient id="gHalo"><stop offset="0" stop-color="#F8C000" stop-opacity=".55"/><stop offset="1" stop-color="#F8C000" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="gLuz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1B8" stop-opacity=".22"/><stop offset=".5" stop-color="#FFF1B8" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>' +
      '<pattern id="pCalles" width="54" height="54" patternUnits="userSpaceOnUse" patternTransform="scale(1 ' + P.sq + ') rotate(' + f(P.rot * 180 / Math.PI) + ')"><path d="M0 27H54M27 0V54" stroke="#EBC17D" stroke-opacity=".07" stroke-width="1.4" fill="none"/><path d="M0 0H54M0 0V54" stroke="#EBC17D" stroke-opacity=".13" stroke-width="2.4" fill="none"/></pattern>' +
      '<pattern id="pTecho" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="scale(1 ' + P.sq + ') rotate(' + f(P.rot * 180 / Math.PI) + ')"><path d="M0 15H30M15 0V30" stroke="#FFF1B8" stroke-opacity=".08" stroke-width="1" fill="none"/><path d="M0 0H30M0 0V30" stroke="#FFF1B8" stroke-opacity=".12" stroke-width="1.6" fill="none"/></pattern>' +
      '<mask id="lunaM" maskUnits="userSpaceOnUse" x="-40" y="-80" width="80" height="80"><rect x="-40" y="-80" width="80" height="80" fill="#fff"/><circle cx="9" cy="-38" r="16" fill="#000"/></mask>' +
      '<filter id="fSombra" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="8"/></filter></defs>';
    s += '<rect width="' + W + '" height="' + H + '" fill="url(#gFondo)"/><rect width="' + W + '" height="' + H + '" fill="url(#pCalles)"/>';

    /* cerros orientales (decorado: al sureste, hacia La Calera) */
    s += '<g class="cerros" aria-hidden="true">';
    [[800, 880, 1.2], [865, 905, .9], [735, 912, .85], [900, 830, .7], [690, 860, .6]].forEach(function (c) {
      var x = c[0], y = c[1], k = c[2];
      s += '<path class="cer1" d="M' + f(x - 62 * k) + ',' + y + 'L' + x + ',' + f(y - 92 * k) + 'L' + f(x + 6 * k) + ',' + y + 'z"/><path class="cer2" d="M' + f(x + 6 * k) + ',' + y + 'L' + x + ',' + f(y - 92 * k) + 'L' + f(x + 70 * k) + ',' + y + 'z"/>';
    });
    s += '</g>';

    /* sombras */
    s += '<g filter="url(#fSombra)" opacity=".6">' + ORDEN.map(function (c) { return '<path fill="#000" d="' + dPoli(c.pts, -14) + '"/>'; }).join("") + '</g>';

    /* municipios, de norte a sur */
    s += '<g id="celdas">';
    ORDEN.forEach(function (c) {
      var col = COL[c.id] || M1, lado1 = mezcla(col[0], "#0E0E0E", .5), lado2 = mezcla(col[0], "#0E0E0E", .68), ld = "";
      var izq = "", der = "";
      c.lados.forEach(function (l) {
        var d = "M" + pt(l.a) + "L" + pt(l.b) + "L" + pt(l.b, c.z) + "L" + pt(l.a, c.z) + "z";
        if (l.izq) izq += d; else der += d;
      });
      var tope = dPoli(c.pts, c.z), pins = "";
      (PV[c.id] || []).forEach(function (p) {
        var q = proy(p.lat, p.lng);
        pins += '<g transform="translate(' + f(q[0]) + ',' + f(q[1] - c.z) + ') scale(1.5)"><ellipse class="pin-s" cx="0" cy="1" rx="6" ry="2.6"/>' + PIN_VENTA + '</g>';
      });
      s += '<g class="mun" data-id="' + c.id + '" style="--c:' + col[0] + ';--ch:' + col[1] + ';--sl:' + lado1 + ';--sr:' + lado2 + '">' +
        '<path class="hit" d="' + tope + dPoli(c.pts) + dLados(c) + '"/>' +
        '<g class="blk"><path class="lado" fill="' + lado1 + '" stroke="' + lado1 + '" stroke-width="1" d="' + izq + '"/><path class="lado" fill="' + lado2 + '" stroke="' + lado2 + '" stroke-width="1" d="' + der + '"/>' +
        '<path class="top" d="' + tope + '"/><path class="top2" fill="url(#pTecho)" d="' + tope + '"/><path class="top2" fill="url(#gLuz)" d="' + tope + '"/><path class="cant" d="' + tope + '"/>' +
        (c.id === "zipaquira" ? '<ellipse class="brillo" cx="' + f(c.ax) + '" cy="' + f(c.ay - c.z) + '" rx="150" ry="95" fill="url(#gHalo)"/>' : '') +
        relleno(c, col, (PV[c.id] || []).map(function (p) { return proy(p.lat, p.lng); }), c.id === "zipaquira" ? proy(Lg.lat, Lg.lng) : null) +
        '<g class="ico" transform="translate(' + f(c.ax) + ',' + f(c.ay - c.z) + ') scale(' + c.esc + ')">' + (ICO[c.id] ? ICO[c.id]() : "") + '</g>' + pins + '</g></g>';
    });
    s += '</g>';

    /* sede del evento */
    var ev = proy(Lg.lat, Lg.lng), ez = ZIP.z;
    s += '<g id="sede" transform="translate(' + f(ev[0]) + ',' + f(ev[1] - ez) + ') scale(1.55)"><ellipse class="onda" cx="0" cy="1" rx="14" ry="6"/><ellipse class="onda o2" cx="0" cy="1" rx="14" ry="6"/><ellipse class="pin-s" cx="0" cy="1" rx="9" ry="3.6"/>' + PIN_EVENTO + '</g>';
    /* brújula */
    s += '<g transform="translate(86,76)" aria-hidden="true"><circle r="34" fill="rgba(14,14,14,.55)" stroke="#EBC17D" stroke-opacity=".5" stroke-width="1.5"/><g transform="rotate(' + f(nang) + ')"><path d="M0,-27L6.5,0L-6.5,0z" fill="#F8C000"/><path d="M0,27L6.5,0L-6.5,0z" fill="#8A5A1A"/></g>' +
      '<text x="' + f(46 * Math.sin(nang * Math.PI / 180)) + '" y="' + f(-46 * Math.cos(nang * Math.PI / 180) + 10) + '" text-anchor="middle" class="nte">N</text></g>';
    s += '</svg>';
    return s;
  }

  /* ---------- rótulos (botones reales) ---------- */
  function pctX(x) { return (x / W * 100).toFixed(2) + "%"; }
  function pctY(y) { return (y / H * 100).toFixed(2) + "%"; }
  function etiquetas(PV) {
    var h = "";
    CFG.municipios.forEach(function (m) {
      var c = CELDAS[m.id]; if (!c) return;
      var n = (PV[m.id] || []).length, lab = m.nombre + (m.sede ? ", sede del evento" : "") + (n ? ", " + n + (n === 1 ? " punto de venta" : " puntos de venta") : (m.puntoSinDireccion ? ", punto de venta en " + m.puntoSinDireccion + ", dirección por WhatsApp" : ", sin punto de venta física"));
      h += '<button type="button" class="mb' + (m.sede ? " sede" : "") + '" data-id="' + m.id + '" aria-label="' + esc(lab) + '" style="left:' + pctX(c.ax + c.ex) + ';top:' + pctY(c.ay - c.z + c.ey) + '">' +
        '<span>' + esc(m.nombre) + '</span>' + (n ? '<b class="n num" aria-hidden="true">' + n + '</b>' : "") + '</button>';
    });
    var ev = proy(Lg.lat, Lg.lng);
    h += '<div class="etq-sede" aria-hidden="true" style="left:' + pctX(ev[0] + 30) + ';top:' + pctY(ev[1] - ZIP.z - 34) + '"><span class="lg-l">La Fraguita · </span>' + esc(CFG.fechaCorta) + '</div>';
    return h;
  }

  /* ---------- estado y eventos ---------- */
  var caja = $("#mapaCaja"), sab = $("#sab"), det = $("#det"), voz = $("#sabVoz"), actual = null, PV = porMunicipio();

  function iniciar() {
    escena.insertAdjacentHTML("afterbegin", construir(PV));
    escena.insertAdjacentHTML("beforeend", etiquetas(PV));
    var total = GS.puntosVisibles().length;
    $("#sabAyuda").textContent = total ? "Toque su municipio y vea dónde comprar." : "Toque su municipio. Los puntos de venta se anuncian pronto; mientras tanto, compre por WhatsApp.";
    $("#sabLeyenda").querySelector(".lg-pv").parentNode.hidden = !total;
    function resaltar(id, on) {
      var g = escena.querySelector('.mun[data-id="' + id + '"]'), b = escena.querySelector('.mb[data-id="' + id + '"]');
      if (g) g.classList.toggle("hov", on); if (b) b.classList.toggle("hov", on);
    }
    $$(".mun", escena).forEach(function (g) {
      var id = g.getAttribute("data-id");
      g.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") resaltar(id, true); });
      g.addEventListener("pointerleave", function () { resaltar(id, false); });
      g.addEventListener("click", function () { abrir(id); });
    });
    $$(".mb", escena).forEach(function (b) {
      var id = b.getAttribute("data-id");
      b.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") resaltar(id, true); });
      b.addEventListener("pointerleave", function () { resaltar(id, false); });
      b.addEventListener("focus", function () { resaltar(id, true); });
      b.addEventListener("blur", function () { resaltar(id, false); });
      b.addEventListener("click", function () { abrir(id); });
    });
    $("#detAtras").addEventListener("click", volver);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && actual) volver(); });
    var m0 = (location.search.match(/[?&]mun=([a-z]+)/) || [])[1];
    if (m0 && MUN[m0]) abrir(m0, true);
  }

  /* ---------- transición sabana <-> municipio ---------- */
  function abrir(id, rapido) {
    if (actual) return;
    var c = CELDAS[id], m = MUN[id]; if (!c || !m) return;
    actual = id;
    escena.style.transformOrigin = (c.ax / W * 100).toFixed(1) + "% " + ((c.ay - c.z) / H * 100).toFixed(1) + "%";
    var seguir = function () {
      sab.hidden = true; det.hidden = false; det.classList.remove("sale"); det.classList.add("entra");
      pintarDetalle(m);
      var t = $("#detTit"); try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
      var r = caja.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * .5) caja.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" });
    };
    if (reducido || rapido) { seguir(); return; }
    escena.classList.add("zoom"); setTimeout(seguir, 360);
  }
  function volver() {
    if (!actual) return;
    var id = actual; actual = null;
    det.classList.add("sale");
    var seguir = function () {
      det.hidden = true; det.classList.remove("entra", "sale"); sab.hidden = false;
      escena.classList.remove("zoom"); escena.classList.add("vuelve"); setTimeout(function () { escena.classList.remove("vuelve"); }, 460);
      var b = escena.querySelector('.mb[data-id="' + id + '"]'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
      voz.textContent = "Mapa de la Sabana.";
    };
    if (reducido) seguir(); else setTimeout(seguir, 220);
  }

  /* ---------- vista municipio ---------- */
  function vineta(id) {
    var c = COL[id] || M1, ic = ICO[id] ? ICO[id]().replace(/class="halo"/g, 'fill="url(#vHalo)"').replace(/url\(#lunaM\)/g, "url(#vLuna)") : "";
    return '<svg viewBox="-82 -118 164 150" focusable="false" style="--c:' + c[0] + '"><defs><radialGradient id="vHalo"><stop offset="0" stop-color="#F8C000" stop-opacity=".5"/><stop offset="1" stop-color="#F8C000" stop-opacity="0"/></radialGradient>' +
      '<mask id="vLuna" maskUnits="userSpaceOnUse" x="-40" y="-80" width="80" height="80"><rect x="-40" y="-80" width="80" height="80" fill="#fff"/><circle cx="9" cy="-38" r="16" fill="#000"/></mask></defs>' +
      '<ellipse cx="4" cy="22" rx="62" ry="12" fill="#000" opacity=".4"/>' +
      '<path d="M-64,2L0,-26L64,2L64,12L0,40L-64,12z" fill="' + mezcla(c[0], "#0E0E0E", .5) + '"/><path d="M-64,2L0,-26L64,2L0,30z" fill="' + c[1] + '"/><path d="M-64,2L0,30L64,2" fill="none" stroke="rgba(255,241,184,.4)" stroke-width="1.4"/>' +
      '<g transform="translate(0,6) scale(1.15)">' + ic + '</g></svg>';
  }
  var mapaDet = null, capaDet = null, tactil = false;
  function gmaps(p) { return "https://www.google.com/maps/dir/?api=1&destination=" + p.lat + "," + p.lng; }
  function pintarDetalle(m) {
    var pvs = PV[m.id] || [], n = pvs.length, nombre = m.nombre;
    $("#detTit").textContent = nombre;
    $("#detIco").innerHTML = vineta(m.id);
    $("#detEb").textContent = m.sede ? "Sede del evento" : "Puntos de venta";
    var sub = n ? (n === 1 ? "1 punto de venta" : n + " puntos de venta") : (m.puntoSinDireccion ? "Punto de venta en " + m.puntoSinDireccion : "Sin punto de venta física por ahora");
    if (m.sede) sub = "Gran Pabellón La Fraguita · " + sub.charAt(0).toLowerCase() + sub.slice(1);
    $("#detSub").textContent = sub;
    var h = "";
    pvs.forEach(function (p, i) {
      var txt = CFG.mensajes.punto.replace("{punto}", p.nombre).replace("{municipio}", nombre);
      h += '<article class="pv" data-i="' + i + '"><span class="pv-n num" aria-hidden="true">' + (i + 1) + '</span><div class="pv-id"><h4>' + esc(p.nombre) + (p.pendiente ? '<span class="pendiente">PENDIENTE · EJEMPLO</span>' : "") + '</h4>' +
        '<p>' + esc(p.direccion) + '</p>' + (p.horario ? '<p class="pv-h">' + esc(p.horario) + '</p>' : "") + '</div>' +
        '<div class="pv-b"><a class="btn btn-linea btn-mini" data-lead="como_llegar" data-dest="punto_venta" data-pv="' + esc(p.id) + '" target="_blank" rel="noopener" href="' + gmaps(p) + '" aria-label="Cómo llegar a ' + esc(p.nombre) + '">Cómo llegar</a>' +
        '<a class="btn btn-oro btn-mini" data-lead="whatsapp" data-dest="punto_venta" data-pv="' + esc(p.id) + '" target="_blank" rel="noopener" href="' + GS.wa(txt) + '" aria-label="WhatsApp sobre ' + esc(p.nombre) + '">WhatsApp</a></div></article>';
    });
    if (!n && m.puntoSinDireccion) {
      var t3 = CFG.mensajes.puntoSinDireccion.replace("{lugar}", m.puntoSinDireccion).replace("{municipio}", nombre);
      h += '<article class="pv vacio"><div class="pv-id"><h4>Punto de venta en ' + esc(nombre) + '</h4><p>Lo encuentra en ' + esc(m.puntoSinDireccion) + '. Escríbanos por WhatsApp y le damos la dirección y el horario.</p></div>' +
        '<div class="pv-b"><a class="btn btn-oro btn-mini" data-lead="whatsapp" data-dest="punto_venta" target="_blank" rel="noopener" href="' + GS.wa(t3) + '">Escribir al ' + esc(CFG.whatsapp.visible) + '</a></div></article>';
    } else if (!n) {
      var t2 = CFG.mensajes.municipio.replace("{municipio}", nombre);
      h += '<article class="pv vacio"><div class="pv-id"><h4>Compre por WhatsApp</h4><p>Todavía no hay punto de venta física en ' + esc(nombre) + '. Escríbanos y le ayudamos a comprar sus boletas.</p></div>' +
        '<div class="pv-b"><a class="btn btn-oro btn-mini" data-lead="whatsapp" data-dest="consulta" target="_blank" rel="noopener" href="' + GS.wa(t2) + '">Escribir al ' + esc(CFG.whatsapp.visible) + '</a></div></article>';
    }
    if (m.combo) {
      var tc = CFG.mensajes.combo.replace("{municipio}", nombre);
      h += '<article class="pv combo"><div class="pv-id"><h4>Combo con bus de ida y vuelta</h4><p>Boleta y bus de ida y vuelta desde ' + esc(nombre) + '. Escríbanos y le armamos su combo.</p></div>' +
        '<div class="pv-b"><a class="btn btn-oro btn-mini" data-lead="whatsapp" data-dest="combo" target="_blank" rel="noopener" href="' + GS.wa(tc) + '">Pregunte por el combo</a></div></article>';
    }
    var lista = $("#detLista"); lista.innerHTML = h;
    $$("a[data-lead]", lista).forEach(function (a) {
      a.addEventListener("click", function () {
        var tipo = a.getAttribute("data-lead"), dest = a.getAttribute("data-dest"), d = { tipo: tipo, origen: "mapa", municipio: m.id };
        if (tipo === "whatsapp") d.producto = dest; else d.destino = dest;
        if (a.getAttribute("data-pv")) d.punto = a.getAttribute("data-pv");
        GS.emitir("lead", d);
      });
    });
    voz.textContent = nombre + ": " + sub + ".";
    var cm = $("#detMapaCaja");
    if (!n) { cm.hidden = true; return; }
    cm.hidden = false;
    GS.cargarLeaflet(function (ok) {
      if (!ok || actual !== m.id) { if (!ok) cm.hidden = true; return; }
      var Lf = window.L;
      if (!mapaDet) {
        tactil = Lf.Browser.mobile || matchMedia("(pointer:coarse)").matches;
        mapaDet = Lf.map("detMapa", { center: [m.lat, m.lng], zoom: 14, zoomControl: false, scrollWheelZoom: false, dragging: !tactil, tap: false, attributionControl: true });
        Lf.tileLayer(CFG.mapa.tiles, { subdomains: CFG.mapa.subdominios || "abc", maxZoom: 19, attribution: CFG.mapa.atribucion }).addTo(mapaDet);
        Lf.control.zoom({ position: "bottomright" }).addTo(mapaDet);
        capaDet = Lf.layerGroup().addTo(mapaDet);
        if (tactil) {
          cm.addEventListener("click", function () { if (!cm.classList.contains("activo")) { cm.classList.add("activo"); mapaDet.dragging.enable(); } });
          document.addEventListener("touchstart", function (e) { if (!cm.contains(e.target) && cm.classList.contains("activo")) { cm.classList.remove("activo"); mapaDet.dragging.disable(); } }, { passive: true });
        } else { $("#mapaAviso").hidden = true; cm.addEventListener("click", function () { mapaDet.scrollWheelZoom.enable(); }); }
      }
      cm.classList.remove("activo"); if (tactil) mapaDet.dragging.disable();
      capaDet.clearLayers();
      var puntos = [];
      pvs.forEach(function (p, i) {
        var icono = Lf.divIcon({ className: "", html: "<span class='pin pin-venta num'>" + (i + 1) + "</span>", iconSize: [26, 26], iconAnchor: [13, 13] });
        Lf.marker([p.lat, p.lng], { icon: icono, title: p.nombre }).bindPopup("<b>" + esc(p.nombre) + (p.pendiente ? " · EJEMPLO" : "") + "</b>" + esc(p.direccion) + (p.horario ? "<br>" + esc(p.horario) : "")).addTo(capaDet);
        puntos.push([p.lat, p.lng]);
      });
      if (m.sede) {
        Lf.marker([Lg.lat, Lg.lng], { icon: Lf.divIcon({ className: "", html: "<span class='pin pin-evento'></span>", iconSize: [26, 26], iconAnchor: [13, 13] }), title: Lg.nombre })
          .bindTooltip("La Fraguita · " + CFG.fechaCorta, { permanent: true, direction: "top", offset: [0, -14], className: "etq" }).addTo(capaDet);
        puntos.push([Lg.lat, Lg.lng]);
      }
      setTimeout(function () {
        mapaDet.invalidateSize();
        if (puntos.length > 1) mapaDet.fitBounds(puntos, { padding: [44, 44], maxZoom: 15 }); else mapaDet.setView(puntos[0], 15);
      }, 90);
    });
  }

  iniciar();
})();
