# Sprint 3 — Semana 2 (26 de noviembre–2 de diciembre de 2026)

- **Sprint:** 3
- **Periodo:** 26 de noviembre–2 de diciembre de 2026.
- **Cierre:** 2 de diciembre de 2026 a las 23:59 (Europe/Madrid).
- **Alcance:** documentación de evidencias de la semana 2. Esta tarea no modifica
  código de producto ni añade dependencias, variables de entorno o migraciones.
- **Objetivo personal:** dos issues y dos pull requests. Es una meta de trabajo,
  no una cuota obligatoria del profesorado ni una nota obtenida.

## Objetivos de la semana

1. Registrar las aportaciones externas publicadas durante la semana con su
   estado real en GitHub a 2 de diciembre de 2026.
2. Separar esas aportaciones del trabajo propio en CineMatch y del feedback
   atendido, sin atribuir al agente pruebas manuales de Cloud o Gmail.
3. Documentar la integración del tráiler en la ficha y la situación de listas y
   de la sugerencia aleatoria de película del PR #30.
4. Dejar preparada la organización de evidencias para la memoria final y la
   semana 3.

## Aportaciones externas

Las cuatro publicaciones son del 1 de diciembre de 2026. No se reparten por días:
se concentraron al final de la semana.

| Fecha | Proyecto | Tipo | Enlace | Estado | Resultado |
|---|---|---|---|---|---|
| 1 dic 2026 | Luis-Lorenzo/Tablero | Issue #57 | <https://github.com/Luis-Lorenzo/Tablero/issues/57> | Abierta | Se rechaza la subida de MP3/OGG/WAV con MIME genérico o vacío. |
| 1 dic 2026 | Luis-Lorenzo/Tablero | PR #58 | <https://github.com/Luis-Lorenzo/Tablero/pull/58> | Abierta, no integrada | Extensión mp3/ogg/wav cuando el MIME es genérico o vacío, con regresión. Enlaza `Closes #57`. |
| 1 dic 2026 | laura080504/Procesos2627 | Issue #39 | <https://github.com/laura080504/Procesos2627/issues/39> | Abierta | Exportar agenda ICS para exámenes y entregas. |
| 1 dic 2026 | JoseJavierML/Querencia | PR #61 | <https://github.com/JoseJavierML/Querencia/pull/61> | Abierta, no integrada | Conserva título, texto y vinilo del borrador al volver del historial y limpia tras guardar. Enlaza `Closes #59`. |

Detalles de las aportaciones:

- **Tablero PR #58** (`head 9c98e8f6a9d5d4257fb8404d9e2408a5cd3d3f19`):
  durante la implementación se ejecutaron 163 pruebas generales correctas y 33
  específicas. Las 33 son un subconjunto de las 163 generales y no se suman.
  `npm run build` terminó correctamente. No se probó un despliegue nuevo.
- **Procesos2627 issue #39:** propuesta de exámenes y entregas para alumnado
  autenticado, zona Europe/Madrid, eventos de todo el día, aislamiento por
  cuenta, UID estable y escapes. No hay implementación ni prueba de una función
  inexistente.
- **Querencia PR #61** (`head ca181f4cb64c73eefa5ee0e9b673daed676c781f`): la
  issue #59 es de otro autor y no se cuenta como issue propia. Historial de
  pruebas durante la implementación: 8/8 regresiones reales con DOM simulado y
  240/240 excluyendo `userModel.test.js`. La suite completa dio 240 correctas y 7
  fallidas en `userModel.test.js` por tiempo de espera de conexión a Mongo desde
  Jest, también con Mongo temporal. Las 8 están incluidas en las 240: no se suman
  ni se afirma que la suite completa esté en verde. No se probó el despliegue
  público. Queda pendiente contrastar esos 7 fallos de `userModel.test.js` con el
  autor y seguir su corrección; la PR está publicada, pero su suite completa no
  equivale a CI en verde.

Resultado personal de la semana: dos issues y dos pull requests publicadas en
tres repositorios; ninguna de las dos PR está integrada. La semana 1 cubrió otros
tres repositorios (Brote, SplitMate y Despensa). Entre ambas semanas suman seis
repositorios externos distintos, contando proyectos y no forks.

La [PR #26 de despensa-inteligente](https://github.com/Isra393/despensa-inteligente/pull/26)
sigue abierta a 2 de diciembre. Es una aportación de la semana 1 y no se cuenta de
nuevo en la semana 2. [semana-1.md](semana-1.md) se conserva como corte histórico.

## Trabajo propio y feedback

| Fecha | Proyecto | Tipo | Enlace | Estado | Resultado |
|---|---|---|---|---|---|
| 26 nov 2026 | chemaa14/Procesos-26-27 | PR #32 | <https://github.com/chemaa14/Procesos-26-27/pull/32> | Integrada el 2 dic | Tráiler o teaser de YouTube en la ficha. Resuelve la issue #31. |
| 2 dic 2026 | chemaa14/Procesos-26-27 | Issue #31 | <https://github.com/chemaa14/Procesos-26-27/issues/31> | Cerrada | Tráiler integrado mediante el PR #32. |
| 2 dic 2026 | chemaa14/Procesos-26-27 | PR #30 | <https://github.com/chemaa14/Procesos-26-27/pull/30> | Abierta, no integrada | Sugerencia aleatoria de película; revisión con un fallo reproducido. |
| 2 dic 2026 | chemaa14/Procesos-26-27 | PR #27 | <https://github.com/chemaa14/Procesos-26-27/pull/27> | Abierta, no integrada | Listas; conflictos con `main` y un fallo de PostgreSQL. |

- **PR #32:** creada el 26 de noviembre a las 19:53:30Z e integrada el 2 de
  diciembre a las 10:08:16Z (merge `f0f4af74fcbb4be98ecd365c895849de4246d8cf`).
  Usa `append_to_response=videos` en la misma llamada a TMDB, con
  `include_video_language=es,en`. Elige tráiler antes que teaser, prefiere español
  y contenido oficial, exige una clave de YouTube de 11 caracteres y devuelve
  `trailer: null` si no hay ninguno válido. El enlace del cliente se abre con
  `noopener noreferrer`. No añade secretos, variables, dependencias ni
  migraciones. Pasaron más de 48 horas antes de integrarla. El responsable del
  proyecto confirmó la integración; el agente no aporta una prueba manual propia
  del tráiler en Cloud ni de un despliegue nuevo.
- **CI del PR #32:**
  <https://github.com/chemaa14/Procesos-26-27/actions/runs/45886997141>,
  correcta. **CI de `main` tras la fusión:** `f0f4af7`,
  <https://github.com/chemaa14/Procesos-26-27/actions/runs/46858083356>,
  correcta.
- **Revisión local del PR #32** (`head 5625982`): 248/248 pruebas generales y
  18/18 con PostgreSQL 17 en una base aislada. Son evidencias históricas de
  revisión del 2 de diciembre, no una ejecución nueva sobre esta documentación.
  No se suman pruebas de ramas distintas como si fueran una única suite.
- **PR #30** (`head 0ee23e2`): aportación entrante creada el 25 de noviembre y
  revisada en la semana 2. Sigue abierta. La revisión del 2 de diciembre registra
  272/272 pruebas generales y 18/18 con PostgreSQL. Se reprodujo un fallo con funciones
  reales y respuestas controladas: si una sugerencia aleatoria de película queda
  pendiente y después se hace una búsqueda manual, la sugerencia tardía abre una
  ficha y sustituye los resultados nuevos. Falta invalidarla en
  `ejecutarBusqueda` y `pedirSugerencia`
  de `Cliente/gui.js`. El
  [comentario del responsable](https://github.com/chemaa14/Procesos-26-27/pull/30#issuecomment-7342061228)
  es un comentario en el PR, no una revisión formal que solicite cambios. La CI
  figura en `action_required`. La sugerencia aleatoria de película no se presenta
  como función disponible ni como recomendación personalizada.
- **PR #27** (`head ad495fa`, sin actualizar): sigue abierta, con conflictos con
  `main` y descripción vacía. La revisión registra 254/254 pruebas generales y
  24/25 con PostgreSQL. Falla `integracion/api-listas-postgres.js:162` porque
  `servidor2.sesiones` es indefinido: el auxiliar no devuelve la instancia.
  El
  [comentario del responsable](https://github.com/chemaa14/Procesos-26-27/pull/27#issuecomment-7342117708)
  está en el PR. La CI figura en `action_required`. La migración SQL 007 no está
  en `main` ni en esta rama; solo sería necesaria si se aceptara una PR futura de
  listas y no se afirma aplicada en Cloud.

La recuperación de contraseña (#25/#26) con la migración 008 sigue integrada y la
validación en Cloud la confirma el responsable del proyecto. El PR #23 de logos
se integró el 24 de noviembre y sigue vigente. El PR #24 está cerrado sin
integrar.

Los dos comentarios propios en PR entrantes y la aceptación del PR #32 son
gestión de feedback en CineMatch. No son aportaciones externas ni convierten la
fusión de una PR ajena en una PR propia.

Discussions está activado en
<https://github.com/chemaa14/Procesos-26-27/discussions>. No se afirma una
participación concreta ni estrellas no verificadas.

## Alcance y pruebas conocidas

- Validación nueva sobre esta rama documental y el código de `main` `f0f4af7`:
  `npm.cmd test` por defecto se interrumpió por `Error: accept ENOBUFS` de Windows
  en `test/api-disponibilidad.test.js:241`; resumen de 247 pruebas, 246 correctas
  y 1 fallo, sin completar la suite. La repetición completa
  `npm.cmd test -- --test-concurrency=4` terminó con 248 pruebas, 248 correctas,
  0 fallos y 82020 ms. La incidencia es de recursos del entorno Windows y solo
  afecta al comando de verificación; no se modificó `package.json`.
- No se ejecutó `npm.cmd run test:postgres` en esta actualización documental. Los
  conteos por PR que aparecen en este documento son registros históricos de
  revisión de cada rama y no se suman entre sí.
- El tráiler cuenta con pruebas de servidor, API e integración del catálogo; no
  se añadió una prueba manual de navegador ni de Cloud en esta tarea.
- La sugerencia aleatoria de película del PR #30 no está integrada: no hay función
  disponible que documentar como producto.

## Cronología

| Fecha | Hecho |
|---|---|
| 26 nov 2026, 19:53:30Z | Se crea el PR #32 del tráiler. |
| 1 dic 2026 | Se publican la issue #57 y la PR #58 de Tablero, la issue #39 de Procesos2627 y la PR #61 de Querencia. |
| 2 dic 2026, 10:08:16Z | Se integra el PR #32 (merge `f0f4af7`) y la CI de `main` queda correcta. |
| 2 dic 2026 | Revisiones locales del PR #32, del PR #30 y del PR #27, y comentarios en los PR entrantes. |
| 2 dic 2026 | Discussions aparece activado en el repositorio. |
| 2 dic 2026 | Se prepara esta documentación de la semana 2. |

## Retrospectiva

- Las cuatro publicaciones externas se concentraron el 1 de diciembre. La lección
  es repartir las aportaciones entre el 3 y el 10 de diciembre y no simular una
  constancia que no existió.
- El tráiler se integró con más de 48 horas de revisión, CI correcta y sin
  secretos, variables, dependencias ni migraciones nuevas.
- La revisión de feedback detectó fallos concretos en los PR #27 y #30. Dejar
  constancia del comentario no equivale a que el fallo esté corregido.
- La calidad de la aportación pesa más que la cuota. El objetivo de dos issues y
  dos PR es personal y no se traduce en una nota.
- La publicación de una aportación no exige la aceptación externa inmediata; la
  integración en el producto sí exige revisión, CI en verde, plazo mínimo de 48
  horas y validación real.

## Pendientes

- Corregir la invalidación de la sugerencia aleatoria de película del PR #30 en
  `ejecutarBusqueda`/`pedirSugerencia` y conseguir CI en verde.
- Resolver los conflictos con `main`, completar la descripción y aclarar el fallo
  de PostgreSQL del PR #27 antes de afirmar una integración.
- Seguir el estado de las PR externas #58, #61 y de la PR #26 de
  despensa-inteligente sin adelantar su aceptación.
- Contrastar con el autor los 7 fallos de Mongo/Jest de la PR #61 de Querencia y
  no equiparar su suite completa a CI en verde.
- Planificar la semana 3 (3–10 de diciembre, revisión el 11 de diciembre) con
  aportaciones repartidas y preparar la memoria final.
- Mantener el seguimiento y las evidencias en README y `docs/` según
  [seguimiento-y-evidencias.md](seguimiento-y-evidencias.md), sin inventar
  tarjetas, identificadores, estimaciones ni horas.

## Fuentes

- Tablero issue #57:
  <https://github.com/Luis-Lorenzo/Tablero/issues/57>
- Tablero PR #58:
  <https://github.com/Luis-Lorenzo/Tablero/pull/58>
- Procesos2627 issue #39:
  <https://github.com/laura080504/Procesos2627/issues/39>
- Querencia PR #61:
  <https://github.com/JoseJavierML/Querencia/pull/61>
- Despensa PR #26:
  <https://github.com/Isra393/despensa-inteligente/pull/26>
- CineMatch PR #32:
  <https://github.com/chemaa14/Procesos-26-27/pull/32>
- CineMatch issue #31:
  <https://github.com/chemaa14/Procesos-26-27/issues/31>
- CineMatch PR #30:
  <https://github.com/chemaa14/Procesos-26-27/pull/30>
- CineMatch PR #27:
  <https://github.com/chemaa14/Procesos-26-27/pull/27>
- CineMatch Discussions:
  <https://github.com/chemaa14/Procesos-26-27/discussions>
