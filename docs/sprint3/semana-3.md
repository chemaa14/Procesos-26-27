# Sprint 3 — Semana 3 (3–10 de diciembre de 2026)

- **Sprint:** 3
- **Periodo:** 3–10 de diciembre de 2026.
- **Corte documental:** 9 de diciembre de 2026, Europe/Madrid.
- **Revisión final del sprint:** 11 de diciembre de 2026.
- **Alcance:** documentación de evidencias de la semana 3 y de la gestión propia
  de CineMatch al 9 de diciembre. Esta tarea no modifica código de producto ni
  añade dependencias, variables de entorno o migraciones.
- **Objetivo personal:** dos issues y dos pull requests por semana; es una meta de
  trabajo, no una cuota obligatoria del profesorado ni una calificación.

No se declara cerrado el plazo del Sprint 3 ni redactada o publicada la memoria
final. El corte es el 9 de diciembre y no se anticipan hechos del 10 o del 11.

## Publicaciones de la semana 3

Siete publicaciones, todas con autor `chemaa14` y en repositorios externos. El
autor detallado y las fechas están en
[`docs/sprint3/evidencias/github-2026-12-09.json`](evidencias/github-2026-12-09.json).
Fechas en Europe/Madrid; la PR #71 se creó el 5 de diciembre a las 00:44 Madrid
(4 de diciembre en UTC).

| Fecha (Madrid) | Proyecto | Tipo | Enlace | Estado al 9 dic |
|---|---|---|---|---|
| 4 dic 2026, 23:44 | VelaElDios/la-grada-colchonera-saas | Issue #70 | <https://github.com/VelaElDios/la-grada-colchonera-saas/issues/70> | Cerrada el 8 dic |
| 5 dic 2026, 00:44 | VelaElDios/la-grada-colchonera-saas | PR #71 | <https://github.com/VelaElDios/la-grada-colchonera-saas/pull/71> | Integrada el 8 dic |
| 5 dic 2026, 19:18 | anitathecheetah/Procesos2627 | Issue #231 | <https://github.com/anitathecheetah/Procesos2627/issues/231> | Cerrada el 6 dic |
| 5 dic 2026, 19:18 | MariaMartinez128/Brote | Issue #12 | <https://github.com/MariaMartinez128/Brote/issues/12> | Abierta |
| 5 dic 2026, 19:29 | B1lly05/SplitMate | PR #41 | <https://github.com/B1lly05/SplitMate/pull/41> | Integrada el 9 dic |
| 7 dic 2026, 11:50 | JoseManuelR2/ProcesosSW | Issue #29 | <https://github.com/JoseManuelR2/ProcesosSW/issues/29> | Cerrada el 9 dic |
| 7 dic 2026, 11:55 | JoseManuelR2/ProcesosSW | PR #30 | <https://github.com/JoseManuelR2/ProcesosSW/pull/30> | Integrada el 9 dic |

Resumen: cuatro issues y tres PR en cinco proyectos (Vela, Ana, Brote, SplitMate
y Maze Duel). Los estados se transcriben del JSON; no se infieren arreglos no
verificados para justificar un cierre.

## Validación por publicación

### VelaElDios/la-grada-colchonera-saas — issue #70 y PR #71

- **Contenido:** DLC del Real Murcia sobre el sistema de la PR #64 del proyecto:
  14 jugadores, 2 místeres (Mario Simón y David Vidal), 4 kits y 4 logros,
  incluido el de Pedro León frente a Mourinho. Es un pack mod propio.
- **Estado:** issue #70 cerrada el 8 dic; PR #71 integrada el 8 dic (merge
  `a9a9281`). Head probado
  `259ebaf982dcfc30da310c1e5bb085ea468ff833`.
- **Pruebas:** historial local de prueba final `npm test` con 367 aprobadas, 0
  fallidas y 0 omitidas; las pruebas específicas son subconjuntos y no se suman.
  Comprobación en navegador local real con cuenta efímera y API en memoria: 14
  jugadores, 4 iniciales, entrenadores y mod. **No** se validó en Cloud.
- **CI:** el head probado tiene conclusión `success`
  (<https://github.com/VelaElDios/la-grada-colchonera-saas/actions/runs/47449120774>).
- **Límite:** el servidor comprueba la plausibilidad del logro por número de
  jefes, no la identidad autoritativa. No se modificaron archivos de `src/` ni
  contratos HTTP; tampoco se añaden dependencias, variables ni migraciones nuevas.
  `pack-murcia.js` contiene reglas compartidas que usa el servidor.

### anitathecheetah/Procesos2627 — issue #231

- **Contenido:** propuesta de proteger los campos de texto del CSV frente a
  fórmulas.
- **Reproducción:** local con `csvSplits` real y entradas `=1+1` y `@SUM(1)`, sin
  abrir Excel ni desplegar.
- **Estado:** cerrada el 6 dic. No se publicó PR en el proyecto de Ana; no se
  confunde con el intento local aparcado de la semana 1.

### MariaMartinez128/Brote — issue #12

- **Contenido:** «Otra frase» crea un registro extra cuando el ánimo de hoy queda
  fuera de las últimas 30 entradas.
- **Reproducción:** local con el servicio y el repositorio en memoria reales: el
  paso de 31 a 32 registros y `triste` de 1 a 2.
- **Estado:** abierta. No se desplegó.

### B1lly05/SplitMate — PR #41

- **Contenido:** los gastos nuevos solo admiten cuentas activas como pagador y
  participantes, conservando históricos y saldos; incluye estado de API y
  selector. La PR enlaza el cierre de la issue #35, que es de **otra persona** y
  no se cuenta como issue propia.
- **Estado:** integrada el 9 dic (merge `7cda142`). Head probado
  `c1c2ad37861651e6deb58ff1154ab9c29a3d8396`.
- **Pruebas:** 485 pruebas locales aprobadas y 0 fallos con `mongomock` y memoria,
  **no** con MongoDB real. Hay 194 avisos de obsolescencia de dependencias, que no
  son fallos. Las regresiones fallaban antes; 82 y 22 son subconjuntos de las 485
  y no se suman. El selector real se comprobó con DOM simulado, no en navegador
  desplegado.
- **CI:** al corte del 9 de diciembre el run actual figura en `failure`; la fecha
  de merge y el estado de CI son datos distintos
  (<https://github.com/B1lly05/SplitMate/actions/runs/47553986538>). Se consultó
  el run: los jobs aparecen vacíos y el log no está disponible; la causa **no** se
  ha diagnosticado. No se afirma CI en verde.

### JoseManuelR2/ProcesosSW — issue #29 y PR #30

- **Contenido:** al recibir una partida distinta, el editor conserva el laberinto
  anterior. La PR compara el identificador previo antes de sobrescribir y
  conserva los bloques con el mismo id.
- **Estado:** issue #29 cerrada el 9 dic; PR #30 integrada el 9 dic (merge
  `8c433d7`), con `Closes #29`. Head probado
  `bef1ea795a2a651f64c5de5fe88fea7a282864bc`.
- **Pruebas:** 142 especificaciones locales aprobadas y 0 fallos, incluidas 7
  regresiones (antes fallaban 3); no son 7 más 142. Cliente real comprobado en
  `node:vm`, no una validación manual del despliegue.
- **CI:** conclusión `success` del head
  (<https://github.com/JoseManuelR2/ProcesosSW/actions/runs/47804876203>).

## Seguimiento de publicaciones anteriores

Según el JSON, al corte del 9 de diciembre:

- Brote PR #2: integrada el 25 de noviembre; al corte del 9 de diciembre su CI en
  el head figura en `failure`. La fecha de merge y el estado de CI son datos
  distintos; estar integrada no implica CI en verde.
- Despensa PR #26: abierta, CI en `action_required`.
- Tablero PR #58: abierta, CI en `action_required`.
- Querencia PR #61: integrada el 5 de diciembre; al corte del 9 de diciembre su
  CI en el head figura en `failure`.
- Laura issue #39: ahora cerrada.
- Resto de issues previas (#25 de Despensa, #24 de SplitMate y #57 de Tablero):
  abiertas.

De las siete PR externas, cinco están integradas y dos abiertas al 9 de diciembre.
No se promete un estado final al 10 de diciembre. Se conserva el historial local
de la semana 2 correspondiente a Querencia PR #61 (240 pruebas pasadas y 7
fallidas por Mongo/Jest) y no se presenta como una suite en verde. Tampoco se
declaran verdes todas las PR históricas por el hecho de estar integradas.

## Gestión propia de CineMatch al 9 de diciembre

Estas acciones son gestión del repositorio propio, no aportaciones externas.
Enlaces y evidencias en el JSON de evidencias.

| Elemento | Estado al 9 dic | Evidencia |
|---|---|---|
| PR #27 (listas) | Cerrada **sin** integrar el 9 dic a las 17:05:27 (Europe/Madrid); sin cambios desde `ad495fa`; conflictos con `main` y descripción vacía | <https://github.com/chemaa14/Procesos-26-27/pull/27#issuecomment-7557409642> |
| PR #30 (sugerencia aleatoria) | Abierta; revisión formal `CHANGES_REQUESTED` el 9 dic a las 17:05:37 | <https://github.com/chemaa14/Procesos-26-27/pull/30#pullrequestreview-6264190817> |
| Issue #29 propia | Abierta | <https://github.com/chemaa14/Procesos-26-27/issues/29> |
| PR #24 (listas) | Cerrada **sin** integrar | <https://github.com/chemaa14/Procesos-26-27/pull/24> |
| PR #33 (documentación semana 2) | Integrada el 2 dic (merge `72b08b3`) | <https://github.com/chemaa14/Procesos-26-27/pull/33> |
| `main` | `72b08b3`, sin cambios funcionales, CI correcta | <https://github.com/chemaa14/Procesos-26-27/actions/runs/46870987878> |

Detalles de la gestión:

- **PR #27:** el cierre se justifica por el mismo commit `ad495fa` desde la
  revisión del 2 de diciembre, los conflictos con `main`, la descripción vacía y
  que `integracion/api-listas-postgres.js:162` usa `servidor2.sesiones`, mientras
  que `crearAplicacion` devuelve solo `servidor` y `logica`; la revisión del 9 de
  diciembre reconfirmó ese contrato. No se repitió la suite completa ni
  PostgreSQL el 9 de diciembre: la última batería histórica es del 2 de diciembre,
  con 254 pruebas generales y 24/25 con PostgreSQL. Listas no integradas y la
  migración 007 no existe en esta rama ni se aplicó en Cloud.
- **PR #30:** sigue abierta, con head `0ee23e2` sin actualizar y CI en
  `action_required`. La revisión del 9 de diciembre repitió la reproducción con
  las funciones reales y respuestas controladas: una sugerencia pendiente y una
  búsqueda manual de «Matrix» posterior; la respuesta tardía oculta los resultados
  y abre la ficha antigua. El fallo está en `ejecutarBusqueda` y
  `pedirSugerencia`: la acción más reciente debe prevalecer. Los 272/18 de la
  semana 2 son historial, no una validación nueva. No se confunde con la PR #30
  externa de Maze Duel, ni con recomendaciones personalizadas, ni es una función
  integrada.
- **Recuperación y tráiler:** la recuperación (#25/#26) con la migración 008, los
  logos (#23) y el tráiler (#31/#32) siguen integrados. Solo consta la
  confirmación anterior del responsable del proyecto sobre la migración 008 y el
  flujo de recuperación en Cloud; esta actualización no aporta pruebas nuevas de
  Cloud ni de entrega real de Gmail.
- **PR #33:** se registra como ya integrada el 2 de diciembre (merge `72b08b3`),
  no pendiente. Su intervalo entre creación e integración (unos 90 segundos) no
  respeta el plazo mínimo de 48 horas; por eso no se afirma un cumplimiento
  general de ese plazo.

## Cronología

| Fecha (Madrid) | Hecho |
|---|---|
| 4 dic 2026, 23:44 | Se crea la issue #70 de Vela. |
| 5 dic 2026, 00:44 | Se crea la PR #71 de Vela. |
| 5 dic 2026, 19:18 | Se publican la issue #231 de Ana y la issue #12 de Brote. |
| 5 dic 2026, 19:29 | Se crea la PR #41 de SplitMate. |
| 7 dic 2026, 11:50–11:55 | Se publican la issue #29 y la PR #30 de Maze Duel. |
| 8 dic 2026, 21:38 | Se integra la PR #71 y se cierra la issue #70 de Vela. |
| 9 dic 2026, 13:48 | Se integra la PR #41 de SplitMate. |
| 9 dic 2026, 16:18 | Se integra la PR #30 y se cierra la issue #29 de Maze Duel. |
| 9 dic 2026, 17:05 | Gestión CineMatch: cierre de la PR #27 y revisión formal de la PR #30. |

## Totales y matriz semanal

Conteos de actividad, **no** nota, cobertura, horas ni cumplimiento de toda la
rúbrica. Fuente:
[`github-2026-12-09.json`](evidencias/github-2026-12-09.json).

| Semana | Issues | PR | Total publicaciones |
|---|---|---|---|
| Semana 1 | 2 | 2 | 4 |
| Semana 2 | 2 | 2 | 4 |
| Semana 3 | 4 | 3 | 7 |
| **Total** | **8** | **7** | **15** |

En total son 15 publicaciones en 9 repositorios externos distintos (no forks ni
revisiones propias). No se suman pruebas de proyectos o ramas diferentes.

## Retrospectiva

- El plan inicial de la semana 3 preveía publicar los días 3, 4, 7 y 9; en la
  práctica se publicó el 4, el 5 y el 7 de diciembre. Las revisiones propias del
  9 de diciembre no son aportaciones externas.
- Las tres PR de la semana 3 se integraron entre el 8 y el 9 de diciembre; dos de
  ellas con CI correcta y una (SplitMate) con CI en `failure` y causa no
  diagnosticada, que se documenta sin ocultar.
- La PR #33 de la semana 2 se integró en unos 90 segundos, por debajo del plazo
  mínimo de 48 horas que la propia definición de done exige. Se registra como
  integrada y se deja constancia de esa inconsistencia sin reescribir el corte
  histórico de la semana 2.
- Los conteos de publicaciones miden actividad, no calidad ni calificación.

## Pendientes

- Redactar y publicar la memoria final del Sprint 3; no está hecha al corte.
- Verificar al 10 de diciembre el estado de las PR abiertas (Despensa #26 y
  Tablero #58) y de las issues abiertas, sin prometer un estado final.
- Mantener separadas las aportaciones externas, la gestión propia y el feedback.
- No dar por integradas las listas ni por aplicada la migración 007.

## Fuentes

- Evidencias: [`github-2026-12-09.json`](evidencias/github-2026-12-09.json).
- Semana 1: [semana-1.md](semana-1.md); semana 2: [semana-2.md](semana-2.md).
- Seguimiento: [seguimiento-y-evidencias.md](seguimiento-y-evidencias.md).
