# Sprint 3 — Documentación

Documentación del Sprint 3 de CineMatch. La recuperación de contraseña local y el
tráiler de la ficha están integrados; las listas siguen pendientes y no se afirma
su integración ni la migración 007, que no existe en esta rama. Corte documental:
9 de diciembre de 2026 (Europe/Madrid). No se declara cerrado el plazo del Sprint
3 (10 de diciembre) ni redactada la memoria final.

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
- [Semana 3 — Evidencias y seguimiento](semana-3.md): siete publicaciones,
  validación por PR, gestión propia del 9 de diciembre, cronología y totales.
- [Seguimiento y evidencias](seguimiento-y-evidencias.md): fuentes de
  seguimiento, paquetes de trabajo, definición de done y evidencias para la
  memoria. Incluye la exportación [github-2026-12-09.json](evidencias/github-2026-12-09.json).
- [Issue #25 — Recuperación de contraseña](issue-25-recuperacion-password.md):
  alcance, contrato HTTP, seguridad, migración 008, pruebas históricas y
  validación manual en Cloud aportada por el responsable del proyecto.

## Estado al 9 de diciembre de 2026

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
  se cerró sin integrar el 9 de diciembre de 2026. La migración 007 no existe en
  esta rama ni se aplicó en Cloud.
- La propuesta de sugerencia aleatoria de película del
  [PR #30](https://github.com/chemaa14/Procesos-26-27/pull/30) sigue abierta, con
  revisión formal `CHANGES_REQUESTED` el 9 de diciembre y CI en
  `action_required`; la issue #29 propia sigue abierta. No es una recomendación
  personalizada ni una función disponible.
- Discussions está activado en
  <https://github.com/chemaa14/Procesos-26-27/discussions>; no se afirma una
  participación concreta ni estrellas no verificadas.
- Las aportaciones externas se registran en
  [semana-1.md](semana-1.md), [semana-2.md](semana-2.md) y
  [semana-3.md](semana-3.md). Las semanas 1 y 2 mantienen sus respectivos cortes
  históricos; el seguimiento al 9 de diciembre está en
  [semana-3.md](semana-3.md) y en el
  [JSON de evidencias](evidencias/github-2026-12-09.json).

## Semanas 1 y 2 (cortes históricos)

Las semanas 1 y 2 se conservan como cortes históricos con sus enlaces: la semana 1
(19–25 de noviembre) en [semana-1.md](semana-1.md) y la semana 2 (26 de
noviembre–2 de diciembre) en [semana-2.md](semana-2.md). No se reescriben sus
fechas ni sus registros de pruebas.

## Semana 3

La semana 3 abarca del 3 al 10 de diciembre de 2026. Sus siete publicaciones
externas (cuatro issues y tres PR) se realizaron entre el 4 y el 7 de diciembre;
el detalle, la validación por PR, la gestión propia del 9 de diciembre y la
cronología están en [semana-3.md](semana-3.md).

Totales al 9 de diciembre, con fuente en
[`github-2026-12-09.json`](evidencias/github-2026-12-09.json): 15 publicaciones en
9 repositorios externos distintos, de ellas 8 issues y 7 PR.

| Semana | Issues | PR | Total |
|---|---|---|---|
| Semana 1 | 2 | 2 | 4 |
| Semana 2 | 2 | 2 | 4 |
| Semana 3 | 4 | 3 | 7 |
| **Total** | **8** | **7** | **15** |

Son conteos de actividad, no una nota ni cobertura.

## Seguimiento y evidencias

El documento de [seguimiento y evidencias](seguimiento-y-evidencias.md) separa el
backlog del producto, el trabajo del Sprint 3 y las evidencias contrastadas con
GitHub. Propone seis paquetes lógicos (`S3-EXT`, `S3-REC`, `S3-TRA`, `S3-LOG`,
`S3-REV` y `S3-DOC`) y documenta la limitación de la carga retrospectiva en
DoneTonic: la fecha de creación de la tarjeta #P32 no representa la cronología de
implementación. No se inventan tarjetas, identificadores, estimaciones ni horas
reales.

La memoria final se completará al terminar la semana 3.
