# La Rasca Salinera

Web del evento: sábado 5 de diciembre de 2026, Gran Pabellón La Fraguita, Zipaquirá. Producción: Dugoent Producciones S.A.S.

HTML, CSS y JS estáticos, sin build. Los precios y cupos salen de `data/disponibilidad.json`, que genera `tools/exportar_disponibilidad.py` leyendo el mapa público del evento en la boletería.

Ver en local: `python -m http.server 8765` y abrir `http://127.0.0.1:8765/`.
