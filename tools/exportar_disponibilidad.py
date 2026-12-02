#!/usr/bin/env python3
"""Exporta data/disponibilidad.json para la landing: precios por persona, etapa vigente, fecha del próximo cambio
y cupo de palcos, leídos del mapa del evento en la boletería.

Uso:   python -I tools/exportar_disponibilidad.py [--id-evento 46] [--sin-red] [--copia RUTA.json] [--salida data/disponibilidad.json]

- El endpoint del mapa es público y no lleva token. La página NO lo llama directo (no trae cabeceras CORS):
  lee el JSON que deja este script, que se vuelve a correr a mano antes de cada publicación (no hay tarea programada).
- Si la API no responde, sale con error y no toca el JSON publicado.
- Lo que sale: precios y cupo de palcos. NO salen ventas de VIP ni Platino, ni tokens, ni datos de compradores.
- Reglas heredadas del mapa v2 aprobado: precio con servicio x1,119; precio por persona de palco = precio del palco / 10,
  redondeado hacia arriba; los palcos de patrocinador no cuentan.
Para otro evento: cambiar --id-evento y las claves de LOCALIDADES.
"""
import argparse
import datetime as dt
import json
import sys
from decimal import ROUND_CEILING, ROUND_HALF_UP, Decimal
from pathlib import Path
from urllib.request import Request, urlopen

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent
BOGOTA = dt.timezone(dt.timedelta(hours=-5))

# clave en la página -> texto que identifica la categoría en la boletería
LOCALIDADES = [
    ("rey", "REY", "palco"),
    ("intenso", "INTENSO", "palco"),
    ("pegao", "PEGAO", "palco"),
    ("vip", "VIP", "zona"),
    ("platino", "PLATINO", "zona"),
]


def cargar(id_evento, sin_red, copia):
    url = f"https://api.tickeo.co/endpoint/evento-mapa/?id_evento={id_evento}"
    if copia:
        p = Path(copia)
        return json.loads(p.read_text(encoding="utf-8")), dt.datetime.fromtimestamp(p.stat().st_mtime, BOGOTA), f"copia:{p.name}"
    if not sin_red:
        try:
            req = Request(url, headers={"User-Agent": "Mozilla/5.0 (landing-evento)", "Accept": "application/json"})
            with urlopen(req, timeout=25) as r:
                j = json.loads(r.read().decode("utf-8"))
            if j.get("success") and j["data"]["mapa"]["mapa_json"]["elements"]:
                return j, dt.datetime.now(BOGOTA), "api"
        except Exception as e:  # noqa: BLE001
            print(f"La API no respondió ({e}). Se usa la última copia.", file=sys.stderr)
    sys.exit("La API no respondió: no se actualiza nada.")


def al_dt(fecha, hora):
    if not fecha:
        return None
    return dt.datetime.strptime(f"{fecha} {hora or '00:00'}", "%Y-%m-%d %H:%M").replace(tzinfo=BOGOTA)


def etapas(cat):
    out = []
    for s in cat.get("stages", []):
        out.append(dict(nombre=s["name"].strip(), base=Decimal(str(s["price"])), ini=al_dt(s.get("startDate"), s.get("startTime")),
                        fin=al_dt(s.get("endDate"), s.get("endTime"))))
    # desempate: a igual inicio, la etapa con fin (más específica) pesa más que la abierta (p. ej. una etapa promocional frente a «Precio Full»)
    out.sort(key=lambda s: (s["ini"] or dt.datetime.min.replace(tzinfo=BOGOTA), 0 if s["fin"] is None else 1))
    return out


def vigente(et, ahora):
    """Etapa vigente y la que rige cuando esta termina: (vig, sig, desde).
    2026-11-30: la boletería dejó VIP y Platino con una etapa de fechas invertidas (fin antes del inicio) y un «Precio Full» ya abierto.
    Se ignoran las etapas invertidas y el cambio se calcula en el instante en que termina la vigente (`desde` = ese fin, no el inicio de la siguiente)."""
    et = [s for s in et if not (s["ini"] and s["fin"] and s["fin"] <= s["ini"])]
    vig = None
    for s in et:
        if s["ini"] and s["ini"] <= ahora and (s["fin"] is None or ahora < s["fin"]):
            vig = s
    if vig is None:
        pas = [s for s in et if s["ini"] and s["ini"] <= ahora]
        vig = pas[-1] if pas else et[0]
    sig, desde = None, None
    if vig["fin"]:
        c = [s for s in et if s is not vig and s["ini"] and s["ini"] <= vig["fin"] and (s["fin"] is None or vig["fin"] < s["fin"])]
        if c:
            sig, desde = c[-1], vig["fin"]
    if sig is None:
        sig = next((s for s in et if s["ini"] and s["ini"] > vig["ini"]), None)
        desde = sig["ini"] if sig else None
    return vig, sig, desde


def con_servicio(base, recargo, personas=1, cargo=0):
    # cargo = cargo fijo de Tickeo por unidad (boleta o palco)
    v = (base * Decimal(str(recargo))).quantize(Decimal(1), rounding=ROUND_HALF_UP) + Decimal(cargo)
    if personas > 1:
        return int((v / personas).quantize(Decimal(1), rounding=ROUND_CEILING))
    return int(v.quantize(Decimal(1), rounding=ROUND_HALF_UP))


def contar_palcos(mj, d, cid):
    cats = {c["id"]: c for c in mj["categories"]}
    vend = {(a["element_id"], a["seat_id"]): int(a["vendidos"]) for a in d["asientos_vendidos"]}
    total = libres = parciales = vendidos = 0
    puestos_total = puestos_libres = 0
    for e in mj["elements"]:
        if e["type"] != "row" or e["category"] != cid:
            continue
        ov = e.get("seatOverrides", {})
        for k in range(1, int(e["requestedSeats"]) + 1):
            sid = f"{e['rowLabel']}-{k}"
            o = ov.get(sid, {})
            cap = int(o.get("palcoCapacity", 10) or 10)
            if o.get("isCourtesy") or any(o.get(x) for x in ("isLocked", "isDisabled", "isDeleted", "disabled", "deleted", "isBlocked")) or o.get("isPalco") is False:
                continue  # cortesía o pasillo: no se vende
            v = vend.get((e["id"], sid), 0)
            total += 1
            puestos_total += cap
            puestos_libres += max(0, cap - v)
            if v >= cap:
                vendidos += 1
            elif v > 0:
                parciales += 1
            else:
                libres += 1
    return dict(palcos_total=total, palcos_libres=libres, palcos_parciales=parciales, palcos_vendidos=vendidos,
                puestos_total=puestos_total, puestos_libres=puestos_libres,
                ocupacion=round(1 - puestos_libres / puestos_total, 3) if puestos_total else None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--id-evento", type=int, default=46)
    ap.add_argument("--sin-red", action="store_true")
    ap.add_argument("--copia")
    ap.add_argument("--salida", default=str(RAIZ / "data" / "disponibilidad.json"))
    ap.add_argument("--recargo", type=float, default=1.119)
    ap.add_argument("--cargo", type=int, default=1000, help="cargo fijo de Tickeo por unidad")
    a = ap.parse_args()

    j, instante, fuente = cargar(a.id_evento, a.sin_red, a.copia)
    d = j["data"]
    mj = d["mapa"]["mapa_json"]
    ahora = dt.datetime.now(BOGOTA)
    zonas = {z["element_id"]: int(z["vendidos"]) for z in d["zonas_vendidas"]}

    locs, proximo = [], None
    for clave, texto, tipo in LOCALIDADES:
        cat = next((c for c in mj["categories"] if texto in c["name"].upper() and "PATROCINADOR" not in c["name"].upper()), None)
        if not cat:
            continue
        et = etapas(cat)
        vig, sig, desde = vigente(et, ahora)
        personas = 10 if tipo == "palco" else 1
        item = dict(
            id=clave, tipo=tipo, nombre=cat["name"].title().replace("Palco ", ""), personas=personas,
            etapa=vig["nombre"],
            precio_persona=con_servicio(vig["base"], a.recargo, personas, a.cargo),
            precio_unidad=con_servicio(vig["base"], a.recargo, 1, a.cargo),
            siguiente=dict(etapa=sig["nombre"], desde=desde.isoformat(), precio_persona=con_servicio(sig["base"], a.recargo, personas, a.cargo), precio_unidad=con_servicio(sig["base"], a.recargo, 1, a.cargo)) if sig else None,
        )
        if sig and (proximo is None or desde < proximo):
            proximo = desde
        if tipo == "palco":
            item.update(contar_palcos(mj, d, cat["id"]))
        else:
            # solo si hay o no cupo: las ventas de zona no se publican
            elementos = [e for e in mj["elements"] if e["type"] == "zone" and e["category"] == cat["id"]]
            vendidas = sum(zonas.get(e["id"], 0) for e in elementos)
            item["disponible"] = vendidas < int(cat.get("capacity") or 10**9)
        locs.append(item)

    salida = dict(
        evento=a.id_evento, generado=instante.isoformat(timespec="seconds"), fuente=fuente,
        servicio_incluido=True, personas_por_palco=10,
        etapa=dict(nombre=locs[0]["etapa"] if locs else None, proximo_cambio=proximo.isoformat() if proximo else None),
        localidades=locs,
    )
    out = Path(a.salida)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"OK {out} · fuente {fuente} · próximo cambio {salida['etapa']['proximo_cambio']}")
    for l in locs:
        extra = f"palcos libres {l['palcos_libres']}/{l['palcos_total']} (parciales {l['palcos_parciales']})" if l["tipo"] == "palco" else f"disponible={l['disponible']}"
        print(f"  {l['id']:<8} ${l['precio_persona']:>9,} p/p · luego ${l['siguiente']['precio_persona'] if l['siguiente'] else '-'} · {extra}")


if __name__ == "__main__":
    main()
