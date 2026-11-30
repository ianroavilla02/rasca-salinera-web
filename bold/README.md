# Módulo de venta Bold (VIP y Platino) · PROTOTIPO, no está en producción

Rama `feat/bold-checkout`. **No está en `main`, así que GitHub Pages no lo publica.** Estado: probado en local contra un Bold simulado; **no probado contra el sandbox real de Bold** (faltan las llaves de pruebas, que ponen Ian o Dugoent).

## Cómo funciona
1. El comprador elige VIP o Platino en `bold/comprar.html`, llena nombre, cédula, correo y celular y acepta el tratamiento de datos.
2. El Worker (`bold/worker/`) calcula el monto **desde `catalogo.js`** (nunca del navegador), reserva las boletas 15 min y firma con la llave secreta (hash de integridad SHA-256 de `{orderId}{monto}{COP}{llaveSecreta}`).
3. Se abre el checkout embebido de Bold (modal, sin salir de la web).
4. Bold avisa al Worker (`/api/webhook`, firma HMAC-SHA256 de base64(cuerpo)). Con `SALE_APPROVED` y monto igual, la orden queda `pagada`.
5. **Dugoent emite la boleta en Tickeo** con los datos de la orden (`bold/admin.html`) y la marca emitida. El QR de Tickeo es lo que se lee en la puerta. Este módulo **no emite boletas ni QR**.

## Precios por fecha (`worker/catalogo.js`)
- Lunes 30-nov hasta las 23:59 (hora de Colombia): 2 boletas VIP por $124.000 · 2 boletas Platino por $89.900.
- Desde las 00:00 del 1-dic hasta el 5-dic: **por persona**, VIP $124.000 y Platino $89.900.
- Sin ventana vigente (antes o después) o con `total: null` (marcador PENDIENTE): no se vende.
- El cambio es automático y se prueba en `test/bold.test.mjs` (incluye el borde 23:59:59 / 00:00:00 y UTC vs Colombia).

## Probar en local (puerto 3950)
```
node --test bold/test/bold.test.mjs      # 10 pruebas
node bold/dev-server.mjs                 # http://127.0.0.1:3950/bold/comprar.html
node bold/simular-webhook.mjs <orderId> <monto>   # simula el pago aprobado
```
El servidor local usa llaves **falsas** y un KV en memoria. En el navegador, el modal de Bold dará `BTN-000` (llave no reconocida): es lo esperado hasta tener la llave de identidad de pruebas real.

## Lo que falta para ponerlo en producción (nada de esto lo hace el CTO)
1. Dugoent: cuenta Bold a su nombre, aprobada, con llaves de identidad y secreta (pruebas y producción) en Bold → Integraciones → Llaves de integración.
2. Quien despliegue (cuenta de Cloudflare de Dugoent o de Ian): `wrangler kv namespace create RS_KV`, pegar el id en `wrangler.toml`, `wrangler secret put BOLD_SECRET_KEY` y `ADMIN_TOKEN`, y poner la llave de identidad en `BOLD_API_KEY`. **Las llaves nunca se escriben en el repo ni en un chat.**
3. En Bold → Integraciones → Webhooks, registrar `https://<worker>/api/webhook`.
4. `bold/config.js`: poner la URL del Worker en `RS_API`.
5. Probar con tarjeta de prueba 4111111111111111 (aprobada) y 4970110000000062 (rechazada), y el botón «Probar el webhook» de Bold.
6. Cambiar `BOLD_ENV` a `production` solo con llaves de producción y el OK de Ian.

## Advertencias técnicas
- **`BOLD_ENV` decide la llave del webhook.** En `sandbox` la firma se valida con llave vacía (así lo documenta Bold para pruebas): en producción dejarlo en `sandbox` permitiría falsificar pagos. Cambiarlo a `production` es parte de la salida.
- **Doble venta:** el cupo del módulo (`cupo` en `catalogo.js`) hoy es `null` (sin tope propio): Dugoent controla el cupo en Tickeo. Si se fija un número, el conteo vive en KV, que no es atómico: dos compras simultáneas en el mismo segundo podrían pasarse por una orden. El control real es que Dugoent solo emite hasta su cupo y devuelve el resto por Bold.
- **SIN VERIFICAR:** unidad de `expirationDate`, nombres de los parámetros que Bold agrega a la URL de retorno, que `metadata.reference` del webhook sea el `orderId` (el código asume que sí), y los límites de monto por método. Se confirman con el sandbox real.
- Los datos del comprador quedan en Cloudflare KV (responsable: Dugoent). Borrarlos tras el evento y el plazo de reclamos; la política de datos vigente está en la web de Santiago y habla de «servicios de Google»: debe actualizarse si se usa este módulo.
