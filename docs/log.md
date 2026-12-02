# Cronología documental

Estado de las fuentes: 2 de diciembre de 2026, Europe/Madrid. Las fechas de
commits proceden de `git log --date=short`. Las publicaciones externas de la
semana 2 se registran con su fecha real de GitHub (1 de diciembre) y no se
reparten por días.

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
| 2026-12-02 | Documentación de la semana 2 preparada en la rama `sprint3/segunda-semana-documentacion`; pendiente de commit y publicación. Se registra la carga retrospectiva en DoneTonic del PBI #P32, sin tratarla como cronología de implementación. | `docs/sprint3/semana-2.md`, `docs/sprint3/seguimiento-y-evidencias.md`. |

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
despensa-inteligente no se cuenta de nuevo en la semana 2.

## Trabajo propio y feedback

- La recuperación de contraseña local consta integrada mediante la issue #25
  cerrada y el PR #26 fusionado, con la migración 008.
- El tráiler de la ficha consta integrado mediante la issue #31 cerrada y el PR
  #32 fusionado el 2 de diciembre (merge `f0f4af7`), sin secretos, variables,
  dependencias ni migraciones nuevas.
- El PR #23 de logos se registra fusionado el 24 de noviembre.
- El PR #24 de listas está cerrado sin integrar. El PR #27 sigue abierto, sin
  actualizar, con conflictos con `main`, descripción vacía y CI en
  `action_required`.
- El PR #30 de sugerencia aleatoria de película sigue abierto. La revisión del 2
  de diciembre deja 272/272 pruebas generales y 18/18 con PostgreSQL, con un fallo
  reproducido de sugerencias tardías; el comentario del responsable no es una
  revisión formal y la CI figura en `action_required`.
- La validación de la migración 008 en Cloud SQL y del flujo en Cloud la aporta
  el responsable del proyecto; no hay prueba automática de Gmail real ni de
  Cloud Run.
- No hay PR publicada en el proyecto de Ana. El intento local quedó aparcado y no
  se contabiliza como aportación publicada.

## Límites

- La semana 2 se documenta a fecha 2 de diciembre; su cierre es hoy a las 23:59 y
  no se declara cerrado el Sprint 3. No se anticipan resultados de la semana 3.
- No existe migración 007 en esta rama.
- Las fechas de aportaciones externas son las publicadas en GitHub; las cuatro de
  la semana 2 son del 1 de diciembre y no se reparten por días.
