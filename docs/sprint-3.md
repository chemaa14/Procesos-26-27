# Sprint 3 — Resumen

Estado de las fuentes: 2 de diciembre de 2026, Europe/Madrid.

Documento de resumen. El detalle operativo, las evidencias y el seguimiento
semanal están en [docs/sprint3](sprint3/README.md). La semana 2 (26 de
noviembre–2 de diciembre) cierra hoy a las 23:59 (Europe/Madrid); no se declara
cerrado el Sprint 3 ni se anticipan resultados de la semana 3 (3–10 de diciembre,
revisión el 11 de diciembre).

## Alcance

- Recuperación de contraseña local integrada.
- Tráiler en la ficha integrado.
- Seguimiento de listas pendiente.
- Sugerencia aleatoria de película del PR #30 pendiente; no es una recomendación
  personalizada.
- Recomendaciones, reseñas, valoraciones, historial y funciones sociales fuera de
  alcance.
- Documentación de las semanas 1 y 2 con aportaciones externas, trabajo propio y
  feedback.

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
- PR #27 abierto, sin actualizar, con conflictos con `main` y descripción vacía.
- La revisión local del PR #27 registra 254 pruebas generales superadas y 24/25
  con PostgreSQL; falla `integracion/api-listas-postgres.js:162` por
  `servidor2.sesiones` indefinido.
- No existe migración 007 en esta rama. No se afirma la integración de listas ni
  la aplicación de esa migración.

## Feedback de la semana 2

El [PR #30](https://github.com/chemaa14/Procesos-26-27/pull/30) de sugerencia
aleatoria de película sigue abierto. La revisión del 2 de diciembre registra
272/272 pruebas generales y 18/18 con PostgreSQL. Se reprodujo un fallo: una
sugerencia aleatoria pendiente que llega tarde puede abrir una ficha y sustituir
los resultados de una búsqueda manual posterior; falta invalidarla en
`ejecutarBusqueda` y `pedirSugerencia` de `Cliente/gui.js`. El comentario del
responsable está en el PR, no es una revisión formal que solicite cambios, y la CI
figura en `action_required`. La función no se presenta como disponible.

## Evidencias de las semanas 1 y 2

- [Semana 1 — evidencias y seguimiento](sprint3/semana-1.md): aportaciones
  externas, trabajo propio, feedback, pruebas conocidas y pendientes.
- [Semana 2 — evidencias y seguimiento](sprint3/semana-2.md): aportaciones
  externas, tráiler, feedback, cronología, retrospectiva y límites.
- [Seguimiento y evidencias](sprint3/seguimiento-y-evidencias.md): paquetes de
  trabajo, fuentes de seguimiento, limitación de la carga retrospectiva en
  DoneTonic y evidencias.
- [Issue #25 — recuperación de contraseña](sprint3/issue-25-recuperacion-password.md):
  contrato HTTP, seguridad, migración y límites de validación.
- [Índice del Sprint 3](sprint3/README.md): calendario y estado.

Las aportaciones externas de la semana 1 son dos issues y dos pull requests. Las
de la semana 2 son dos issues y dos pull requests publicadas el 1 de diciembre;
ninguna de las dos PR está integrada. La validación de la migración 008 en Cloud
SQL y del flujo en Cloud la aporta el responsable del proyecto; el agente no
realizó pruebas propias de Gmail real ni de Cloud.

## Pendientes

- Corregir la invalidación de la sugerencia aleatoria de película del PR #30 y
  conseguir CI en verde.
- Resolver los conflictos, la descripción y el fallo de PostgreSQL del PR #27
  antes de afirmar una integración.
- Seguir la PR #26 externa de despensa-inteligente sin adelantar su estado.
- Repartir las aportaciones de la semana 3 (3–10 de diciembre) y preparar la
  memoria final.
- Mantener separadas las aportaciones externas, el trabajo propio y el feedback.
