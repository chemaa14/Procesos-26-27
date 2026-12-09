# Cronología documental

Estado de las fuentes: 9 de diciembre de 2026, Europe/Madrid. Las fechas de
commits proceden de `git log --date=short`. Las publicaciones externas de las
semanas 2 y 3 se registran con su fecha real de GitHub y no se reparten por días.
Los cortes históricos de las semanas 1 y 2 se conservan.

## Hitos del repositorio

| Fecha | Hito | Evidencia |
|---|---|---|
| 2026-09-30 | Commit inicial y primeras notas del proyecto. | `425bcc7`, `0e97f4f`, `ed4e975`. |
| 2026-10-09 | Estructura por capas, CI, usuarios en memoria y API. | `103a2e6`, `c9e6c6e`, `2b707ea`, `4c0e825`. |
| 2026-10-10 | Sesiones, interfaz de sesión y rutas protegidas. | `bec2673`, `77d6405`, `08732a5`. |
| 2026-10-10 | Persistencia de usuarios con PostgreSQL. | `ea94a0c`. |
| 2026-10-11 | Arranque para Cloud Run, roles y logs. | `0c8cbc6`, `3715e9a`, `113154b`. |
| 2026-10-15 | Normalización y validación de correo. | `5d8182d`. |
| 2026-10-21 | Google OAuth, sesiones persistentes y diagnóstico. | `8c615e3`, `e3bac9e`. |
| 2026-10-22 | Confirmación por correo y mejoras de cuentas. | `ff0b23c`, `763659d`. |
| 2026-10-23 | Cierre del Sprint 1. | `da7006e`, merge `364d383`. |
| 2026-11-12 | S2-01: TMDB, búsqueda paginada, ficha y pruebas. | `39c465f`, `0b7bd59`, `6de51bd`. |
| 2026-11-12 | S2-02: plataformas, persistencia y API. | `3a9dbee`. |
| 2026-11-13 | S2-02: selector y disponibilidad. | `5632fe7`. |
| 2026-11-13 | Mejora de interfaz y README de Sprint 2. | `125c209`, merge `234640e`. |
| 2026-11-22 | Logos de proveedores en ficha y selector. | `12606d7`. |
| 2026-11-24 | Recuperación de contraseña local integrada. | `02ee4fe`; PR #26 y migración 008 en el README. |
| 2026-11-25 | Revisión documental de la semana 1 del Sprint 3. | `docs/sprint3/semana-1.md`; [PR #28](https://github.com/chemaa14/Procesos-26-27/pull/28) y merge `e64910d84401a28e160a156239c5bacb063010d5`. |
| 2026-11-26 | PR #32 para el tráiler en la ficha, creada a las 19:53:30Z. | PR #32; issue #31. |
| 2026-12-01 | Cuatro aportaciones externas publicadas: issue #57 y PR #58 en Tablero, issue #39 en Procesos2627 y PR #61 en Querencia. | Enlaces en [semana-2.md](sprint3/semana-2.md). |
| 2026-12-02 | Tráiler integrado: PR #32 fusionada (merge `f0f4af7`) y CI de `main` correcta. | `f0f4af7`; [CI del PR](https://github.com/chemaa14/Procesos-26-27/actions/runs/45886997141) y [CI de main](https://github.com/chemaa14/Procesos-26-27/actions/runs/46858083356). |
| 2026-12-02 | Revisiones locales: PR #32 248/248 generales y 18/18 PostgreSQL; PR #30 272/272 y 18/18; PR #27 254/254 y 24/25. | Registros históricos de revisión; no son ejecuciones sobre esta documentación. |
| 2026-12-02 | Discussions activado en el repositorio. | `has_discussions: true`; sin afirmar participación concreta. |
| 2026-12-02 | Documentación de la semana 2: commit `8851eb3` integrado mediante el PR #33, creado a las 11:23:27Z y fusionado a las 11:24:57Z (merge `72b08b3`). Se registra la carga retrospectiva en DoneTonic del PBI #P32, sin tratarla como cronología de implementación. | `8851eb3`, `72b08b3`; `docs/sprint3/semana-2.md`, `docs/sprint3/seguimiento-y-evidencias.md`. |
| 2026-12-04 | Aportación externa: issue #70 en VelaElDios/la-grada-colchonera-saas (DLC del Real Murcia), creada a las 23:44 Madrid. | [semana-3.md](sprint3/semana-3.md). |
| 2026-12-05 | Aportaciones externas: PR #71 en Vela (00:44 Madrid), issue #231 en anitathecheetah/Procesos2627, issue #12 en Brote y PR #41 en SplitMate. | [semana-3.md](sprint3/semana-3.md). |
| 2026-12-07 | Aportaciones externas: issue #29 y PR #30 en JoseManuelR2/ProcesosSW. | [semana-3.md](sprint3/semana-3.md). |
| 2026-12-08 | Se integra la PR #71 de Vela (merge `a9a9281`) y se cierra la issue #70. | [semana-3.md](sprint3/semana-3.md). |
| 2026-12-09 | Se integran la PR #41 de SplitMate (merge `7cda142`) y la PR #30 de Maze Duel (merge `8c433d7`); se cierra la issue #29 de Maze Duel. | [semana-3.md](sprint3/semana-3.md). |
| 2026-12-09 | Gestión CineMatch: PR #27 cerrada sin integrar (comentario 17:05:27 Madrid) y revisión formal `CHANGES_REQUESTED` de la PR #30 (17:05:37). `main` sigue en `72b08b3` con CI correcta. | Comentarios y revisión en [semana-3.md](sprint3/semana-3.md) y en el JSON de evidencias. |

## Aportaciones externas de la semana 1

El detalle, los enlaces y los conteos de pruebas están en
[docs/sprint3/semana-1.md](sprint3/semana-1.md). Fechas registradas allí:

- 23 de noviembre de 2026: issue #25 en Isra393/despensa-inteligente y PR #2 en
  MariaMartinez128/Brote.
- 24 de noviembre de 2026: issue #24 en B1lly05/SplitMate.
- 25 de noviembre de 2026: PR #26 en Isra393/despensa-inteligente.

La PR #2 de Brote se registra como integrada el 25 de noviembre según la evidencia
de la semana 1. La PR #26 de despensa-inteligente permanece abierta a 2 de
diciembre y sigue siendo una aportación de la semana 1.

## Aportaciones externas de la semana 2

El detalle está en [semana-2.md](sprint3/semana-2.md). Las cuatro publicaciones
se realizaron el 1 de diciembre de 2026:

- Issue #57 y PR #58 en Luis-Lorenzo/Tablero.
- Issue #39 en laura080504/Procesos2627.
- PR #61 en JoseJavierML/Querencia.

Ninguna de las dos PR está integrada a 2 de diciembre. La PR #26 de
despensa-inteligente no se cuenta de nuevo en la semana 2. Al corte del 9 de
diciembre, Querencia PR #61 sí aparece integrada (5 de diciembre) y Laura issue
#39 cerrada; Despensa #26 y Tablero #58 siguen abiertas.

## Aportaciones externas de la semana 3

El detalle está en [semana-3.md](sprint3/semana-3.md). Siete publicaciones entre el
4 y el 7 de diciembre de 2026, todas de `chemaa14`:

- Issue #70 y PR #71 en VelaElDios/la-grada-colchonera-saas (PR integrada el 8 de
  diciembre).
- Issue #231 en anitathecheetah/Procesos2627 (cerrada el 6 de diciembre).
- Issue #12 en MariaMartinez128/Brote (abierta).
- PR #41 en B1lly05/SplitMate (integrada el 9 de diciembre; CI en `failure`).
- Issue #29 (cerrada el 9 de diciembre) y PR #30 (integrada el 9 de diciembre) en
  JoseManuelR2/ProcesosSW.

Totales al 9 de diciembre: 15 publicaciones externas en 9 repositorios distintos
(8 issues y 7 PR). De las siete PR, cinco integradas y dos abiertas; estar
integrada no implica CI en verde.

## Trabajo propio y feedback

- La recuperación de contraseña local consta integrada mediante la issue #25
  cerrada y el PR #26 fusionado, con la migración 008.
- El tráiler de la ficha consta integrado mediante la issue #31 cerrada y el PR
  #32 fusionado el 2 de diciembre (merge `f0f4af7`), sin secretos, variables,
  dependencias ni migraciones nuevas.
- El PR #23 de logos se registra fusionado el 24 de noviembre.
- El PR #24 de listas está cerrado sin integrar. El PR #27 se cerró sin integrar
  el 9 de diciembre de 2026: mismo commit `ad495fa` desde el 2 de diciembre,
  conflictos con `main` y descripción vacía. No se afirma la integración de listas
  ni la migración 007, que no existe en esta rama.
- El PR #30 de sugerencia aleatoria de película sigue abierto, con head `0ee23e2`
  sin actualizar y CI en `action_required`. La revisión formal del 9 de diciembre
  (`CHANGES_REQUESTED`) reproduce el fallo de sugerencias tardías; los 272/272
  generales y 18/18 con PostgreSQL son historial del 2 de diciembre. La issue #29
  propia sigue abierta.
- El PR #33 de documentación de la semana 2 consta integrado el 2 de diciembre
  (commit `8851eb3`, merge `72b08b3`). Su intervalo de unos 90 segundos no respeta
  el plazo mínimo de 48 horas; no se afirma un cumplimiento general de ese plazo.
- La validación de la migración 008 en Cloud SQL y del flujo en Cloud la aporta
  el responsable del proyecto; no hay prueba automática de Gmail real ni de
  Cloud Run.
- No hay PR publicada en el proyecto de Ana. El intento local quedó aparcado y no
  se contabiliza como aportación publicada.

## Límites

- El corte documental es el 9 de diciembre de 2026. Las semanas 1 y 2 se conservan
  como cortes históricos; no se declara cerrado el plazo del Sprint 3 (10 de
  diciembre) ni redactada la memoria final.
- No existe migración 007 en esta rama.
- Las fechas de aportaciones externas son las publicadas en GitHub; no se
  reparten por días más allá de su fecha real.
- No se inventa el hash del commit de esta documentación: se registrará cuando se
  cree.
