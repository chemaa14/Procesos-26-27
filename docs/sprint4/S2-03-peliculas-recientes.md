# S2-03 — Indicar las tres últimas películas vistas

Como usuario, quiero indicar mis tres últimas películas vistas para que CineMatch
las tenga en cuenta al recomendarme.

## Comportamiento

- Se eligen pulsando un hueco libre, que abre un buscador en «Para ti» (desde el
  31/12/2026), o desde los resultados de la búsqueda con «Añadir a mis 3 últimas»
  (hasta el 30/12/2026, «La he visto»). Al guardarlas pasan también a «Películas vistas». La posición 1
  es la más reciente.
- Para cambiar una se quita y se elige otra, que ocupa su posición. Hasta pulsar
  **Guardar** es un borrador; si el guardado falla, lo guardado antes no cambia.
- Solo se admiten tres películas distintas que existan en TMDB (o ninguna).

## Contrato

| Ruta | Resultado |
|---|---|
| `GET /api/recientes` | `{ "peliculas": [{ id, titulo, anio, cartel }] }`, con 0 o 3 elementos |
| `PUT /api/recientes` | Recibe `{ "peliculas": [id, id, id] }` y devuelve la selección guardada |

Errores: 400 `RECIENTES_INVALIDAS`, 401 sin sesión, 403 sin `X-CineMatch: 1`, 404 si
una película no existe, 502/503/504 si falla TMDB. La cuenta se toma siempre de la
sesión; un cuerpo con otros campos se rechaza.

## Datos

`sql/009-peliculas-recientes.sql` crea `peliculas_recientes` (cuenta, posición 1–3,
identificador de TMDB), sin posiciones ni películas repetidas por cuenta. No se
guardan títulos ni carteles: se consultan al leer. Si TMDB retira una película, el
hueco se muestra como «retirada del catálogo» para poder sustituirla.

## Trazabilidad

| Tarea | Evidencia |
|---|---|
| T01 Persistencia | `sql/009-peliculas-recientes.sql`, `integracion/recientes-postgres.js` |
| T02 API | `Servidor/peliculas-recientes.js`, `test/api-recomendaciones.test.js` |
| T03 y T04 Selección y sustitución | `Cliente/panel-recomendaciones.js`, `Cliente/recientes-estado.js` |
| T05 Pruebas | `test/peliculas-recientes.test.js`, `test/recientes-cliente.test.js` |
