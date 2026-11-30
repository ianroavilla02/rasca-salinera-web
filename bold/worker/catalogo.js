// Catálogo de venta Bold: productos y precios POR FECHA. Es la única fuente de precios del módulo.
// Los precios nunca vienen del navegador: el Worker calcula el monto aquí.
//
// Cada ventana define qué se vende: `total` (COP) por `unidadesPorPack` boletas. El cambio de ventana
// ocurre solo, a la hora indicada. Un `total: null` es un marcador PENDIENTE: esa ventana no se puede comprar.
// Regla de Ian (2026-11-30): no se publica ningún precio que Ian no haya dado.
//
// Todas las fechas llevan -05:00 (hora de Colombia).

const HOY_DESDE = "2026-11-30T00:00:00-05:00";
const CAMBIO = "2026-12-01T00:00:00-05:00";   // 00:00 del 1-dic
const FIN = "2026-12-06T00:00:00-05:00";      // venta hasta las 23:59 del 5-dic (PENDIENTE IAN: ¿cerrar antes, p. ej. al abrir puertas?)

export const CATALOGO = {
  vip: {
    nombre: "VIP",
    // Cupo de BOLETAS para este canal. null = sin tope propio (lo controla Dugoent; ver README).
    cupo: null,
    precios: [
      // Ian, 2026-11-30: 2x1, solo hoy lunes 30-nov hasta las 23:59.
      { desde: HOY_DESDE, hasta: CAMBIO, total: 124000, unidadesPorPack: 2, detalle: "2 boletas VIP por $124.000 · solo hoy · silla por orden de llegada", nota: "2x1 de hoy · Ian 2026-11-30" },
      // Ian, 2026-11-30: Black Friday por persona del 1 al 5 de diciembre.
      { desde: CAMBIO, hasta: FIN, total: 124000, unidadesPorPack: 1, detalle: "1 boleta VIP · por persona · silla por orden de llegada", nota: "Black Friday por persona · Ian 2026-11-30" }
    ]
  },
  platino: {
    nombre: "Platino",
    cupo: null,
    precios: [
      { desde: HOY_DESDE, hasta: CAMBIO, total: 89900, unidadesPorPack: 2, detalle: "2 boletas Platino por $89.900 · solo hoy · entrada general", nota: "2x1 de hoy · Ian 2026-11-30" },
      { desde: CAMBIO, hasta: FIN, total: 89900, unidadesPorPack: 1, detalle: "1 boleta Platino · por persona · entrada general", nota: "Black Friday por persona · Ian 2026-11-30" }
    ]
  }
};

export const MONEDA = "COP";
export const MAX_UNIDADES_POR_ORDEN = 6; // boletas por compra, para frenar compras masivas
