# S2-05 — Valoraciones del 1 al 10 y listas de películas

Sprint 4 · H3 · DoneTonic P26. Las listas son una ampliación pedida por el alumno el
30 de diciembre de 2026 dentro de este PBI: no se crea un PBI nuevo. Cubren el
requisito CM-RF-15 con una implementación nueva, que no usa el código ni la
migración 007 de las PR #24 y #27, cerradas sin integrar.

## Reglas

**Valoraciones**
- Una puntuación entera de 1 a 10 por cuenta y película; se cambia o se quita desde la ficha.
- Es privada: no hay media de usuarios ni se muestra a otras cuentas.
- El recomendador no la usa todavía.

**Listas**
- Privadas. Hasta 20 por cuenta y 100 películas por lista, sin repetidas.
- Nombre de 1 a 60 caracteres, único en la cuenta sin distinguir mayúsculas.
- Se guarda el identificador de TMDB; título, año y cartel se consultan al abrirla,
  de 12 en 12 y de la añadida más reciente a la más antigua.
- Una película retirada de TMDB conserva su hueco para poder quitarla.
- Borrar una lista pide confirmación y no se puede deshacer.

**Películas vistas**
- Lista fija que tienen todas las cuentas, también las anteriores: no se crea, renombra
  ni borra, no cuenta entre las 20 y admite 5000 películas. Es privada.
- El botón «La he visto» de la ficha marca y desmarca.
- Puntuar una película o guardarla entre las tres últimas (S2-03) la marca como vista.
  Quitar la puntuación no la desmarca, y desmarcarla conserva la puntuación.
- Marcarla en la ficha no cambia las tres últimas, y el recomendador no usa esta lista.

## API

Todas exigen sesión confirmada; las que cambian datos, también `X-CineMatch: 1`. La
cuenta sale de la sesión. Una lista ajena responde 404, igual que una inexistente.

| Ruta | Métodos |
|---|---|
| `/api/peliculas/:id/valoracion` | GET, PUT `{puntuacion}`, DELETE |
| `/api/listas` | GET, POST `{nombre}` |
| `/api/listas/:id` | GET (`?pagina=`), PUT `{nombre}`, DELETE |
| `/api/listas/:id/peliculas/:peliculaId` | PUT, DELETE |

«Películas vistas» usa las mismas rutas con el identificador `vistas`. Puntuar devuelve
también `vista`, que indica si la película ha quedado marcada.

Errores: `VALORACION_INVALIDA` y `LISTA_INVALIDA` (400), `LISTA_NO_ENCONTRADA` (404),
`LISTA_DUPLICADA`, `LISTA_LIMITE` y `LISTA_FIJA` (409).

## Pruebas

- `integracion/contrato-opiniones.js`: el mismo contrato en memoria y en PostgreSQL,
  con aislamiento entre cuentas y máximos ante cambios simultáneos.
- `test/opiniones.test.js`: API sin sesión, con otra cuenta y con datos inválidos.
- `test/opiniones-cliente.test.js`: respuestas atrasadas, errores y cambio de cuenta.
- `integracion/opiniones-postgres.js`: restricciones y persistencia. También superada
  con un rol que solo tiene los permisos de abajo.
- Navegador local con TMDB real: puntuar, crear, renombrar, borrar, añadir y quitar,
  recargar y cerrar sesión; en escritorio y a 320 px sin desbordamiento.

Resultado del 30 de diciembre de 2026: 385 pruebas generales y 37 de PostgreSQL
superadas. Validado en local por el alumno el mismo día; integrado
con la PR #38 y desplegado en Cloud Run, donde el alumno confirmó la integración.

## Despliegue

Aplicado en Cloud SQL el 30 de diciembre de 2026, en una sola transacción y con copia
automática de ese día: cuatro tablas y permisos comprobados.

**Antes** de integrar, aplicar en Cloud SQL `sql/011-valoraciones.sql` y
`sql/012-listas.sql`: el servidor no arranca si faltan las tablas. La 012 copia a «Películas vistas» las tres
últimas ya guardadas, solo la primera vez. Permisos:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.valoraciones, public.listas TO cinematch_app;
GRANT SELECT, INSERT, DELETE ON TABLE public.listas_peliculas, public.peliculas_vistas TO cinematch_app;
```

Sin cambios en variables, Secret Manager, OAuth, Cloud Run ni dependencias.
