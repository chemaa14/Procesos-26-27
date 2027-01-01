# S2-06 — Reseñas

Sprint 4 · H3 · DoneTonic P27 (T96–T101).

## Reglas

- Una reseña por cuenta y película, de 1 a 2000 caracteres. Se edita o se borra desde la
  ficha; borrarla pide confirmación.
- La ven los usuarios con sesión iniciada, con el nombre de la cuenta y la fecha. El
  servidor no envía correos ni identificadores de cuenta. Si el nombre contiene `@` (puede
  pasar al entrar con Google), se muestra «Usuario de CineMatch».
- Antes de publicar se indica con qué nombre aparecerá.
- **Spoilers:** los marca quien escribe. El texto no se añade a la página hasta que el
  lector pulsa «Mostrar».
- Se muestran de 10 en 10, de la más reciente a la más antigua. La propia va aparte y
  editar no la adelanta.
- El HTML se muestra como texto. Se rechazan textos vacíos, demasiado largos o con
  caracteres de control o que invierten el sentido de la escritura.
- Reseñar marca la película como vista, igual que puntuarla. Borrar la reseña no la desmarca.
- La puntuación sigue siendo privada y no se muestra junto a la reseña.
- Las reseñas de una cuenta eliminada dejan de mostrarse.
- Lo escrito sin publicar se conserva al cambiar de ficha, hasta recargar o salir.
- **Moderación** (pedida por el alumno el 31/12/2026): una cuenta administradora ve «Retirar
  reseña» en las de otras cuentas. Pide confirmación, borra solo esa reseña y no se puede
  deshacer. No se avisa al autor, que puede volver a escribir otra.
- Sin comentarios, votos ni denuncias de usuarios: quedan fuera de este PBI.

## API

Exigen sesión confirmada; las que cambian datos, también `X-CineMatch: 1`. La cuenta sale
de la sesión: solo un administrador puede retirar la reseña de otra persona.

| Ruta | Métodos |
|---|---|
| `/api/peliculas/:id/resenas` | GET (`?pagina=`): la propia y las de otras cuentas |
| `/api/peliculas/:id/resena` | PUT `{texto, spoilers}`, DELETE: solo la propia |
| `/api/peliculas/:id/resenas/:usuarioId` | DELETE: solo administradores (403 al resto) |

El identificador del autor (`autorId`) solo se envía a administradores. Cada retirada queda en los
registros (`resena_retirada`) con quién la hizo y a qué cuenta, sin el texto.

Errores `RESENA_INVALIDA` (400) y `RESENA_NO_ENCONTRADA` (404). Límite: 30 publicaciones o ediciones por cuenta y hora (429).

## Pruebas

- `integracion/contrato-resenas.js`: mismo contrato en memoria y en PostgreSQL.
- `integracion/resenas-postgres.js`: restricciones y publicaciones simultáneas. También
  superada con un rol que solo tiene los permisos de abajo.
- `test/opiniones.test.js`: moderación solo con rol de administrador, API sin sesión, con otra cuenta, datos inválidos, límite y
  registros sin el texto de la reseña.
- `test/opiniones-cliente.test.js`: publicar, editar, cancelar, borrar, spoilers, borradores
  y respuestas atrasadas.
- Navegador local con TMDB real y cuentas ficticias: recorrido completo, spoiler con
  teclado y 320 px sin desbordamiento.

Resultado del 31 de diciembre de 2026: 399 pruebas generales y 44 de PostgreSQL superadas.
Integrada con la PR #39 y desplegada el 31 de diciembre de 2026; el alumno la validó en la web publicada.

## Despliegue

**Aplicada en Cloud SQL el 31 de diciembre de 2026**, con los permisos comprobados. En
cualquier otra base hay que aplicar antes `sql/013-resenas.sql`: el servidor
no arranca si falta la tabla. Permisos:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.resenas TO cinematch_app;
```

Sin cambios en variables, Secret Manager, OAuth, Cloud Run ni dependencias.
