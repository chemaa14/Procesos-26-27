# Sprint 3 — Resumen

Estado de las fuentes: 9 de diciembre de 2026, Europe/Madrid.

Documento de resumen. El detalle operativo, las evidencias y el seguimiento
semanal están en [docs/sprint3](sprint3/README.md). Las aportaciones personales
previstas están terminadas, pero no se declara cerrado el plazo del Sprint 3 (10
de diciembre, con revisión el 11) ni redactada la memoria final. La semana 2
(26 de noviembre–2 de diciembre) se conserva como corte histórico; ya no se
describe como si cerrara hoy.

## Alcance

- Recuperación de contraseña local integrada.
- Tráiler en la ficha integrado.
- Seguimiento de listas pendiente: PR #24 y PR #27 cerradas sin integrar.
- Sugerencia aleatoria de película del PR #30 pendiente, con revisión formal
  `CHANGES_REQUESTED` del 9 de diciembre; no es una recomendación personalizada.
- Recomendaciones, reseñas, valoraciones, historial y funciones sociales fuera de
  alcance.
- Documentación de las semanas 1, 2 y 3 con aportaciones externas, trabajo propio
  y feedback.

## Recuperación de contraseña

La funcionalidad permite solicitar un enlace de un solo uso y restablecer la
contraseña sin iniciar sesión. El token se almacena como SHA-256, caduca a los
30 minutos, invalida el anterior al reenviar y revoca las sesiones al cambiar la
contraseña. Se aplican límites de 60 segundos, cinco por cuenta/hora y 100
globales/hora.

Evidencia: `sql/008-recuperacion-password.sql`, `test/api-recuperacion.test.js`,
`test/recuperacion.test.js`, `test/correo-recuperacion.test.js` e
`integracion/recuperacion-postgres.js`. La issue #25 está cerrada y el PR #26
fusionado según el [README](../README.md).

## Tráiler en la ficha

Integrado mediante el [PR #32](https://github.com/chemaa14/Procesos-26-27/pull/32),
fusionado el 2 de diciembre de 2026 (merge `f0f4af7`), que resuelve la issue #31.
La ficha usa `append_to_response=videos` en la misma llamada a TMDB, con vídeos en
español e inglés. Prefiere tráiler a teaser, español a inglés y contenido oficial;
exige una clave válida de YouTube de 11 caracteres y devuelve `trailer: null` si
no hay ninguno válido. El enlace del cliente se abre con `noopener noreferrer`.
No añade secretos, variables, dependencias ni migraciones.

## Estado de listas

- PR #24 cerrado sin integrar.
- PR #27 cerrado sin integrar el 9 de diciembre de 2026: mismo commit `ad495fa`
  desde el 2 de diciembre, conflictos con `main` y descripción vacía.
- La revisión del 9 de diciembre reconfirmó que
  `integracion/api-listas-postgres.js:162` usa `servidor2.sesiones`, mientras que
  `crearAplicacion` devuelve solo `servidor` y `logica`. La última batería
  histórica es del 2 de diciembre: 254 pruebas generales y 24/25 con PostgreSQL;
  no se repitió el 9 de diciembre.
- No existe migración 007 en esta rama. No se afirma la integración de listas ni
  la aplicación de esa migración.

## Feedback de la semana 3

El [PR #30](https://github.com/chemaa14/Procesos-26-27/pull/30) de sugerencia
aleatoria de película sigue abierto, con head `0ee23e2` sin actualizar y CI en
`action_required`. La revisión formal del 9 de diciembre (`CHANGES_REQUESTED`)
reprodujo el fallo: una sugerencia aleatoria pendiente que llega tarde puede abrir
una ficha y sustituir los resultados de una búsqueda manual posterior; falta
invalidarla en `ejecutarBusqueda` y `pedirSugerencia` de `Cliente/gui.js`. Los
272/272 generales y 18/18 con PostgreSQL son historial del 2 de diciembre, no una
validación nueva. La issue #29 propia sigue abierta y la función no se presenta
como disponible.

## Evidencias de las semanas 1, 2 y 3

- [Semana 1 — evidencias y seguimiento](sprint3/semana-1.md): aportaciones
  externas, trabajo propio, feedback, pruebas conocidas y pendientes.
- [Semana 2 — evidencias y seguimiento](sprint3/semana-2.md): aportaciones
  externas, tráiler, feedback, cronología, retrospectiva y límites.
- [Semana 3 — evidencias y seguimiento](sprint3/semana-3.md): siete publicaciones,
  validación por PR, gestión propia del 9 de diciembre, cronología y totales.
- [Seguimiento y evidencias](sprint3/seguimiento-y-evidencias.md): paquetes de
  trabajo, fuentes de seguimiento, limitación de la carga retrospectiva en
  DoneTonic y evidencias.
- [Issue #25 — recuperación de contraseña](sprint3/issue-25-recuperacion-password.md):
  contrato HTTP, seguridad, migración y límites de validación.
- [Índice del Sprint 3](sprint3/README.md): calendario y estado.
- [Evidencias GitHub al 9 de diciembre](sprint3/evidencias/github-2026-12-09.json):
  exportación con las 15 publicaciones y la gestión propia.

Las aportaciones externas de la semana 1 son dos issues y dos pull requests. Las
de la semana 2 son dos issues y dos pull requests publicadas el 1 de diciembre.
Las de la semana 3 son cuatro issues y tres pull requests publicadas entre el 4 y
el 7 de diciembre. En total son 15 publicaciones en 9 repositorios externos
distintos, de ellas 8 issues y 7 PR; son conteos de actividad, no una nota. La
validación de la migración 008 en Cloud SQL y del flujo en Cloud la aporta el
responsable del proyecto; el agente no realizó pruebas propias de Gmail real ni de
Cloud.

## Pendientes

- Redactar y publicar la memoria final del Sprint 3.
- Verificar al 10 de diciembre el estado de las PR externas abiertas (Despensa #26
  y Tablero #58) sin prometer un estado final.
- Corregir la invalidación de la sugerencia aleatoria de película del PR #30 y
  conseguir CI en verde.
- Mantener separadas las aportaciones externas, el trabajo propio y el feedback.
