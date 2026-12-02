# Sprint 3 — Documentación

Documentación del Sprint 3 de CineMatch. La recuperación de contraseña local y el
tráiler de la ficha están integrados; las listas siguen pendientes y no se afirma
su integración ni la migración 007, que no existe en esta rama.

## Calendario

| Semana | Periodo | Cierre y revisión |
|---|---|---|
| Semana 1 | 19–25 de noviembre de 2026 | Cierre 25 nov a las 23:59 (Europe/Madrid); revisión 26 nov |
| Semana 2 | 26 de noviembre–2 de diciembre de 2026 | Cierre 2 dic a las 23:59 (Europe/Madrid) |
| Semana 3 | 3–10 de diciembre de 2026 | Cierre 10 dic; revisión 11 dic |

## Documentos

- [Semana 1 — Evidencias y seguimiento](semana-1.md): aportaciones externas,
  trabajo propio, feedback recibido, pruebas conocidas y pendientes.
- [Semana 2 — Evidencias y seguimiento](semana-2.md): aportaciones externas,
  tráiler, feedback, pruebas, cronología, retrospectiva y límites.
- [Seguimiento y evidencias](seguimiento-y-evidencias.md): fuentes de
  seguimiento, paquetes de trabajo, definición de done y evidencias para la
  memoria.
- [Issue #25 — Recuperación de contraseña](issue-25-recuperacion-password.md):
  alcance, contrato HTTP, seguridad, migración 008, pruebas históricas y
  validación manual en Cloud aportada por el responsable del proyecto.

## Estado al 2 de diciembre de 2026

- La recuperación de contraseña local (#25) está integrada mediante el
  [PR #26](https://github.com/chemaa14/Procesos-26-27/pull/26), fusionado. El
  responsable del proyecto confirmó la migración 008 en Cloud SQL y el
  funcionamiento en Cloud; el agente no realizó pruebas propias de Gmail ni de
  Cloud.
- El tráiler de la ficha (#31) está integrado mediante el
  [PR #32](https://github.com/chemaa14/Procesos-26-27/pull/32), fusionado el 2 de
  diciembre (merge `f0f4af7`). No añade secretos, variables, dependencias ni
  migraciones.
- El PR #23 de logos se integró el 24 de noviembre y sigue vigente.
- Listas: el [PR #24](https://github.com/chemaa14/Procesos-26-27/pull/24) está
  cerrado sin integrar y el [PR #27](https://github.com/chemaa14/Procesos-26-27/pull/27)
  sigue abierto, sin actualizar, con conflictos con `main` y descripción vacía.
  La revisión local del PR #27 deja 254 pruebas generales superadas y 24/25 con
  PostgreSQL; falla `integracion/api-listas-postgres.js:162` por
  `servidor2.sesiones` indefinido.
- La propuesta de sugerencia aleatoria de película del
  [PR #30](https://github.com/chemaa14/Procesos-26-27/pull/30) sigue abierta, con
  un fallo reproducido y CI en `action_required`. No es una recomendación
  personalizada ni una función disponible.
- Discussions está activado en
  <https://github.com/chemaa14/Procesos-26-27/discussions>; no se afirma una
  participación concreta ni estrellas no verificadas.
- Las aportaciones externas de la semana 1 se registran en [semana-1.md](semana-1.md)
  y las de la semana 2 en [semana-2.md](semana-2.md), con su estado real en
  GitHub a 2 de diciembre.

## Semana 2

La semana 2 abarca del 26 de noviembre al 2 de diciembre de 2026 y cierra hoy a
las 23:59 (Europe/Madrid). Sus cuatro aportaciones externas se publicaron el 1 de
diciembre: issue #57 y PR #58 de Tablero, issue #39 de Procesos2627 y PR #61 de
Querencia. Ninguna de las dos PR está integrada. El detalle, la retrospectiva y
los pendientes están en [semana-2.md](semana-2.md).

## Seguimiento y evidencias

El documento de [seguimiento y evidencias](seguimiento-y-evidencias.md) separa el
backlog del producto, el trabajo del Sprint 3 y las evidencias contrastadas con
GitHub.
Propone seis paquetes lógicos (`S3-EXT`, `S3-REC`, `S3-TRA`, `S3-LOG`, `S3-REV` y
`S3-DOC`) y documenta la limitación de la carga retrospectiva en DoneTonic: la
fecha de creación de la tarjeta #P32 no representa la cronología de
implementación. No se inventan tarjetas, identificadores, estimaciones ni horas
reales.

La memoria final se completará al terminar la semana 3.
