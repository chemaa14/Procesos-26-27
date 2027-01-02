# Sprint 4 — Cierre de funcionalidades, interfaz y seguridad

- **Fechas:** 29 de diciembre de 2026 – 4 de enero de 2027.
- **Capacidad del alumno:** unas 2 horas semanales, para validar, revisar e integrar.
- **Reparto:** el agente (Claude) diseña, implementa y revisa; el alumno valida.
  Sustituye en este sprint al reparto ChatGPT/opencode de los anteriores.
- **Backlog completo:** [CineMatch_Sprint4_Backlog_propuesta.xlsx](CineMatch_Sprint4_Backlog_propuesta.xlsx).
  Los puntos son una propuesta de tamaño relativo, no horas.

## Estado al 2 de enero de 2027

El hito 2 se adelanta al hito 1 a petición del alumno.

| Elemento | Implementado en rama | Probado en local | PR | Integrado | Cloud SQL | Cloud Run |
|---|---|---|---|---|---|---|
| S2-03 Tres últimas películas vistas | Sí | Sí | [#36](https://github.com/chemaa14/Procesos-26-27/pull/36) | Sí | 009 aplicada | Desplegado; validado por el alumno |
| S2-04 Tres recomendaciones personalizadas | Sí | Sí | [#36](https://github.com/chemaa14/Procesos-26-27/pull/36) | Sí | 009 aplicada | Desplegado; validado por el alumno |
| S4-01-T01 «¿Qué vemos hoy?» | Sí | Sí | [#30](https://github.com/chemaa14/Procesos-26-27/pull/30) | Sí | Sin cambios | Desplegado; validado por el alumno |
| S4-02 Seguridad | Sí | Sí | [#37](https://github.com/chemaa14/Procesos-26-27/pull/37) | Sí | 010 aplicada | Desplegado: cabeceras y bloqueo al intento 11 comprobados el 30/12 |
| S2-05 Valoraciones y listas | Sí | Sí | [#38](https://github.com/chemaa14/Procesos-26-27/pull/38) | Sí | 011 y 012 aplicadas | Desplegado el 30/12 |
| S2-06 Reseñas | Sí | Sí | [#39](https://github.com/chemaa14/Procesos-26-27/pull/39) | Sí | 013 aplicada | Desplegado; validado por el alumno el 31/12 |
| S4-01-T04 Navegación por secciones | Sí | Sí | [#40](https://github.com/chemaa14/Procesos-26-27/pull/40) | Sí | Sin cambios | Desplegado; validado por el alumno el 01/01 |
| S4-01-T05 Películas al entrar | Sí | Sí | [#41](https://github.com/chemaa14/Procesos-26-27/pull/41) | Sí | Sin cambios | Desplegado; validado por el alumno el 01/01 |
| S4-01-T03, T06 y T07 Auditoría, coherencia y accesibilidad | Sí | Sí | No | No | Sin cambios | Validada en local por el alumno el 02/01; pendiente en la web |
| S4-02-T06 y T07 Permisos, dependencias, CI y secretos | Sí | Sí | [#42](https://github.com/chemaa14/Procesos-26-27/pull/42) | Sí | Sin cambios | No cambia la aplicación |

Una rama por entrega, creada desde `main`; la actual es `sprint4/h5-interfaz`.

- [S2-03 — Tres últimas películas vistas](S2-03-peliculas-recientes.md)
- [S2-04 — Recomendador](S2-04-recomendador.md)
- [S4-02 — Refuerzo de seguridad](S4-02-seguridad.md)
- [S2-05 — Valoraciones y listas](S2-05-valoraciones-y-listas.md)
- [S2-06 — Reseñas](S2-06-resenas.md)
- [S4-01-T04 — Navegación por secciones](S4-01-navegacion.md)
- [S4-01-T05 — Películas al entrar](S4-01-portada.md)
- [S4-01-T03, T06 y T07 — Auditoría y accesibilidad](S4-01-interfaz.md)

## Integración de la PR #30 (S4-01-T01)

Aportación de Isra393 para la issue #29. Se conserva su commit y se añaden, sobre su
rama, la unión con `main` y estas correcciones:

- **Respuestas que llegan tarde:** manda la acción más reciente. Buscar, cambiar de
  página, abrir o cerrar una ficha, cambiar de plataformas o salir descartan la
  sugerencia pendiente; pedir una sugerencia descarta la búsqueda sin terminar.
  `test/gui-carreras.test.js` ejecuta el `gui.js` real con respuestas retrasadas:
  cinco de sus siete pruebas fallan sin la corrección.
- **Candidatas incompletas:** se descarta solo la película mal formada, no la página.
- **Total anunciado:** no supera las películas que entran en el sorteo.

La propuesta de comparar la búsqueda al recibir la respuesta no se aplicó porque no
cubría una búsqueda todavía sin terminar. Sin migraciones, variables ni dependencias.

## Migración 009 en Cloud SQL

Aplicada el 29 de diciembre de 2026 por el agente desde Cloud SQL Studio, con la
sesión y la autorización del alumno, en la base `cinematch` de `cinematch-db`.

- **Antes:** copia automática del mismo día a las 15:28 y recuperación a un momento
  determinado activa; la tabla no existía.
- **Después:** tabla vacía con sus claves y restricciones; `cinematch_app` tiene
  `SELECT`, `INSERT` y `DELETE`, y no `UPDATE` ni `TRUNCATE`.
- **Aplicación publicada:** siguió respondiendo tras la migración y sirve el
  recomendador desde la integración de la PR #36. El alumno la integró el mismo día
  y confirmó que funciona.

## Registro en DoneTonic

Registrado el 29 de diciembre de 2026 como Sprint 4 (#S4, del 29/12 al 04/01):
6 PBI y 44 tareas. Tras integrar la PR #36, las 14 que estaban en Verificando
pasaron a Hecho. El 30 de diciembre se añadieron tres tareas de listas y vistas: 47 en total.

| PBI | DoneTonic | Tareas | Procedencia | Estado de las tareas |
|---|---|---|---|---|
| S2-03 | P23 | T72–T76 | Sprint 2, replanificado | Hecho |
| S2-04 | P25 | T77–T84 | Sprint 2, replanificado | Hecho |
| S2-05 | P26 | T85–T89, T131–T133 | Sprint 2, replanificado; T131–T133 (listas y vistas) añadidas el 30/12 a petición del alumno | Hecho |
| S2-06 | P27 | T96–T101 | Sprint 2, replanificado | Hecho |
| S4-01 | P37 | T111–T123 | Nuevo | T111–T113, T115 y T116 en Hecho; resto pendiente |
| S4-02 | P38 | T124–T130 | Nuevo | Hecho |

- Las tareas transversales TR-01 a TR-05 son T111 y T120–T123, dentro de P37,
  para no crear un tercer PBI nuevo.
- «Verificando» significa implementado y probado en local, a falta de la
  validación del alumno, la revisión y la integración.
- S2-08 (P29) y S2-09 (P30) siguen en el backlog, fuera del sprint, hasta
  confirmar la capacidad.
- Los PBI heredados conservan sus fechas de creación y estimaciones originales.
  Los puntos propuestos en el Excel no se han pasado al gestor.
- El Sprint 3 (#S3) figura como planificado, del 11/12 al 25/12 y con tres PBI
  sin terminar (P32, P33 y P34). No coincide con el Sprint 3 documentado y no se
  ha modificado.
- Capturas: [backlog inicial](evidencias/donetonic-backlog-inicial-2026-12-29.jpg),
  [Sprint 3 inicial](evidencias/donetonic-sprint3-inicial-2026-12-29.jpg),
  [tablero recién creado](evidencias/donetonic-sprint4-tablero-inicial-2026-12-29.jpg)
  y [tablero registrado](evidencias/donetonic-sprint4-registrado-2026-12-29.jpg).

## Comprobaciones del 29 de diciembre

- Pruebas automáticas en memoria y con PostgreSQL 17 en un contenedor exclusivo
  y desechable.
- Recorrido en navegador local, en escritorio y a 375 px, con TMDB real y una
  cuenta ficticia: sustituir una película, guardar, volver a entrar, pedir
  recomendaciones, abrir una ficha y volver. Capturas en [evidencias](evidencias/).
- Primera validación del alumno: pidió refinar S2-04 porque «Drama español» ignoraba
  el país y repetía resultados. Corregido y vuelto a probar con TMDB real; detalle en
  [S2-04](S2-04-recomendador.md). Validado por el alumno el mismo día, en local.
- Ampliación pedida después: búsqueda por director. Probada con TMDB real (Sorogoyen,
  Almodóvar, Nolan y otros); pendiente de su validación.
- No se ha probado en Cloud SQL ni en Cloud Run.

## Cambios de configuración

- **Cloud SQL:** migración nueva `sql/009-peliculas-recientes.sql` y permisos
  `SELECT`, `INSERT` y `DELETE` para `cinematch_app`, **antes** de desplegar: el
  servidor no arranca si falta la tabla.
- **Cloud SQL:** `sql/010-limites-peticiones.sql` y sus permisos, aplicados el 30 de
  diciembre, antes de desplegar S4-02. Detalle en [S4-02](S4-02-seguridad.md).
- **Cloud SQL:** `sql/011-valoraciones.sql`, `sql/012-listas.sql` y sus permisos,
  aplicados el 30 de diciembre, antes de desplegar S2-05. Detalle en [S2-05](S2-05-valoraciones-y-listas.md).
- **Cloud SQL:** `sql/013-resenas.sql` y sus permisos, aplicados el 31 de diciembre, antes
  de desplegar S2-06. Detalle en [S2-06](S2-06-resenas.md).
- **`.env`, `.env.example`, Secret Manager, OAuth, Cloud Run y permisos de Google
  Cloud:** sin cambios. **Dependencias:** ninguna nueva.
