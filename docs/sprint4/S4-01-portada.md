# S4-01-T05 — Películas al entrar (issue #35)

Como usuario, quiero ver películas al entrar para descubrir algo sin tener que buscar.
Responde a la [issue #35](https://github.com/chemaa14/Procesos-26-27/issues/35). No es una
recomendación personalizada: esa función es [S2-04](S2-04-recomendador.md).

## Comportamiento

- **En tus plataformas:** populares en TMDB incluidas por suscripción en las plataformas
  guardadas, en España. Va primero y se renueva al guardar otras plataformas.
- **En cartelera:** películas que TMDB sitúa en cines de España.
- Hasta 12 por fila, sin repetir entre filas. Sin plataformas solo sale la cartelera, con
  un enlace para elegirlas.
- Si falla una fila se muestra la otra; si fallan las dos, el error. En ambos casos se
  puede reintentar.
- Una búsqueda sustituye a la portada y **Quitar búsqueda** la recupera. Se descartan las
  respuestas de otra cuenta o de una búsqueda ya quitada.
- «¿Qué vemos hoy?» pasa a estar debajo de la portada y de los resultados.

## Contrato

`GET /api/portada`, con sesión y sin parámetros:
`{ region, conPlataformas, incompleta, filas: [{ tipo, peliculas: [{ id, titulo, anio, cartel }] }] }`,
con `tipo` igual a `plataformas` o `cartelera`.

Errores: 400 `PORTADA_INVALIDA`, 401 sin sesión, 405 con otro método, 429 por exceso de
peticiones y 502/503/504 si falla TMDB. Las plataformas salen siempre de la sesión.

## Límites

- Si TMDB no tiene el título en español se muestra el original, a veces en otro alfabeto.
- Puede incluir películas ya vistas.
- Sin migraciones, variables ni dependencias nuevas.

## Evidencia

- `test/portada.test.js` (filas, sin plataformas, vacío, error, sesión) y
  `test/gui-carreras.test.js` (búsqueda quitada con respuesta tardía).
- 01/01/2027, en local con TMDB real: con y sin plataformas, ficha y Atrás, búsqueda con y
  sin resultados, y 320 px sin desbordamiento de la página. Validada por el alumno en local.
- Integrada con la PR #41, que cerró la issue #35, y desplegada el 1 de enero de 2027; el
  alumno la validó en la web publicada.
