# Seguimiento y evidencias — Sprint 3

Estado de las fuentes: 9 de diciembre de 2026, Europe/Madrid. Las semanas 1 y 2 se
conservan como cortes históricos.

## Enfoque del seguimiento
El seguimiento documental se recoge en `README.md` y `docs/` y se contrasta con issues, PR, comentarios,
commits y CI de GitHub.


## Calendario
Sprint 3: 19 de noviembre–10 de diciembre de 2026, con revisión final el 11 de
diciembre. La meta personal de dos issues y dos PR por semana es una meta de
trabajo, no una cuota oficial del profesorado.

| Semana | Periodo | Cierre |
|---|---|---|
| Semana 1 | 19–25 de noviembre de 2026 | 25 nov, 23:59 (Europe/Madrid) |
| Semana 2 | 26 de noviembre–2 de diciembre de 2026 | 2 dic, 23:59 (Europe/Madrid) |
| Semana 3 | 3–10 de diciembre de 2026 | 10 dic; revisión final 11 dic |

## Fuentes de seguimiento

| Nivel | Qué agrupa | Dónde se registra |
|---|---|---|
| Backlog del producto | Funciones implementadas y pendientes de CineMatch | `README.md` y documentos de sprint |
| Trabajo y seguimiento del Sprint 3 | Paquetes, tareas y su estado | [semana-1.md](semana-1.md), [semana-2.md](semana-2.md) y [semana-3.md](semana-3.md) |
| Evidencias | Issues, PR, commits, CI y capturas fechadas | GitHub, [github-2026-12-09.json](evidencias/github-2026-12-09.json) y este documento |

Las etiquetas `S3-EXT`, `S3-REC`, `S3-TRA`, `S3-LOG`, `S3-REV` y `S3-DOC` son
paquetes lógicos del seguimiento, no identificadores de DoneTonic ni formatos
`#P` o `#T`. No se pide recrear PBI ni tareas en DoneTonic.

## Matriz de alcance y seguimiento

| Paquete | Contenido | Estado al corte | Criterio para cerrar | Evidencia |
|---|---|---|---|---|
| S3-EXT | Aportaciones externas de las semanas 1, 2 y 3 | Publicadas; seguimiento hasta el 10 dic | Participación publicada y seguida hasta el 10 de diciembre | [semana-1.md](semana-1.md), [semana-2.md](semana-2.md), [semana-3.md](semana-3.md) |
| S3-REC | Recuperación de contraseña: issue #25, PR #26 y migración 008 | Integrado | Evidencia enlazada | README y [issue #25](issue-25-recuperacion-password.md) |
| S3-TRA | Tráiler: issue #31 y PR #32 | Integrado (merge `f0f4af7`) | Evidencia enlazada | [semana-2.md](semana-2.md) |
| S3-LOG | Logos de proveedores: PR #23 | Integrado | Evidencia enlazada | README |
| S3-REV | Revisión de feedback: PR #27 y PR #30 | PR #27 cerrada sin integrar; PR #30 con revisión formal del 9 dic | Fallos corregidos y CI en verde, o cierre razonado | [semana-3.md](semana-3.md) |
| S3-DOC | Documentación y artefactos: semanas y memoria final | Semanas 1–3 documentadas; memoria final pendiente | Documentos publicados y memoria cerrada | Este documento |

## Aportaciones externas y feedback

Al corte del 9 de diciembre de 2026 son 15 publicaciones externas en 9
repositorios distintos, de ellas 8 issues y 7 PR. Son conteos de actividad, no una
nota ni cobertura. Fuente:
[`github-2026-12-09.json`](evidencias/github-2026-12-09.json).

La semana 2 abarca del 26 de noviembre al 2 de diciembre de 2026, con publicaciones
el 1 de diciembre y corte histórico el 2 de diciembre: issue #57 y PR #58 de
Tablero, issue #39 de Procesos2627 y PR #61 de Querencia. Al 9 de diciembre,
Querencia #61 figura integrada (merge el 5 de diciembre), con CI en `failure`
observada en el head al corte —la fecha de merge y el estado de CI son datos
distintos—, y Laura issue #39 está cerrada; Despensa #26 y Tablero #58 siguen
abiertas.

- Issue #57: <https://github.com/Luis-Lorenzo/Tablero/issues/57>
- PR #58: <https://github.com/Luis-Lorenzo/Tablero/pull/58>
- Issue #39: <https://github.com/laura080504/Procesos2627/issues/39>
- PR #61: <https://github.com/JoseJavierML/Querencia/pull/61>

La semana 3 publica cuatro issues y tres PR entre el 4 y el 7 de diciembre; el
detalle está en [semana-3.md](semana-3.md). De las siete PR externas totales, cinco
están integradas y dos abiertas al 9 de diciembre. Estar integrada no implica CI en
verde: al corte del 9 de diciembre constan runs en `failure` asociados al head de
esas PR integradas (Brote #2, Querencia #61 y SplitMate #41), sin afirmar
coincidencia temporal con la fusión ni una nueva validación de Brote.

El feedback propio sobre PR entrantes y la aceptación del PR #32 son gestión en
CineMatch, no aportaciones externas. La PR #27 se cerró sin integrar el 9 de
diciembre y la PR #30 recibió una revisión formal `CHANGES_REQUESTED` ese mismo
día; la PR #30 sigue abierta, con el fallo reproducido y CI en `action_required`,
y no es una recomendación personalizada. Se conserva el historial local de la
semana 2 correspondiente a Querencia PR #61 (240 pruebas pasadas y 7 fallidas por
Mongo/Jest) sin presentarlo como suite en verde. Se conservan como evidencia histórica la
[CI del PR #32](https://github.com/chemaa14/Procesos-26-27/actions/runs/45886997141)
y la [CI de `main` tras la fusión](https://github.com/chemaa14/Procesos-26-27/actions/runs/46858083356),
ambas correctas.

El plan de la semana 3 preveía publicar los días 3, 4, 7 y 9; en la práctica se
publicó el 4, el 5 y el 7 de diciembre, y las revisiones propias del 9 de
diciembre no son aportaciones externas. La revisión final del sprint es el 11 de
diciembre y la memoria final sigue pendiente.

## Artefactos y GitHub

| Fuente | Utilidad | Límite |
|---|---|---|
| [Pulse](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/using-pulse-to-view-a-summary-of-repository-activity) | Resume issues, PR y commits por periodo (por defecto, 7 días) para la actividad de CineMatch y la gestión del feedback. | No cubre todas las aportaciones del alumno a otros repos, no es un burndown ni mide horas, cobertura o calidad. Enlace al [Pulse del repositorio](https://github.com/chemaa14/Procesos-26-27/pulse), sin afirmar que se haya abierto hoy. |
| [Projects Insights](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/about-insights-for-projects) | Ofrece gráficos históricos y Burnup sobre los elementos de un Project; es distinto de Insights del repositorio. | Uso opcional y solo si los datos y el periodo corresponden de verdad; crear un Project ahora no demuestra seguimiento original ni supone acceso, existencia o plan de cuenta. |

Artefactos del cierre del Sprint 3:

- [Exportación GitHub al 9 de diciembre](evidencias/github-2026-12-09.json) con
  metadatos públicos: 15 aportaciones, 8 issues, 7 PR y la gestión propia de
  CineMatch. Es el artefacto ya exportado; no se modifica desde esta tarea.
- Tabla de aportaciones por semana con URL, autor, fecha y estado al corte, en
  [semana-1.md](semana-1.md), [semana-2.md](semana-2.md) y
  [semana-3.md](semana-3.md).
- Trazabilidad por apartados en la [semana 3](semana-3.md): contenido, estado,
  pruebas y CI de cada publicación, sin una matriz tabular adicional. La
  integración se identifica por `integrada_utc` no nulo en el JSON de evidencias,
  no por la mera existencia de un SHA.
- Cronología de publicaciones y revisiones, y comparación entre plan y realizado.
- Captura fechada existente de la carga retrospectiva en DoneTonic (#P32):
  [donetonic-p32-carga-retrospectiva-2026-12-02.png](evidencias/donetonic-p32-carga-retrospectiva-2026-12-02.png).
  No hay capturas de PR, comentarios, CI ni fusiones en `docs/sprint3/evidencias`;
  esos datos son enlaces y el JSON de evidencias. Si se necesitan capturas de
  GitHub, quedan pendientes y no se generan en esta tarea.

### Gráfico propuesto

«Aportaciones externas publicadas acumuladas»: unidad, número de aportaciones;
zona Europe/Madrid; un registro por issue o PR propia en repositorios de
compañeros. No se cuentan commits, merges ni feedback propio, ni se duplica una
aportación entre semanas. No se suman pruebas de ramas distintas. No se estiman
horas ni se dibuja una línea ideal retroactiva. Un gráfico de actividad o conteos
no es un burndown de horas o alcance pendiente. El gráfico es un siguiente paso
opcional y no se genera en esta tarea; tampoco se crea un CSV ni un burndown
inventado. La exportación JSON ya existente basta como artefacto de evidencias.

## Definición de done

- Aportación publicada: issue útil con reproducción y resultado esperado, o PR
  pequeña con regresión y resultados honestos. La aceptación externa no es
  requisito para considerarla publicada.
- Integración en el producto: diff revisado, CI en verde, plazo mínimo de 48
  horas, migración aplicada si corresponde y validación real registrada.
- Documentación: publicada mediante PR y aceptada; no basta con redactarla en
  local.

## Registro de validación

Registro histórico: `npm.cmd test -- --test-concurrency=4` terminó con 248 de 248
pruebas correctas durante la documentación de la semana 2, con la incidencia
inicial `ENOBUFS` de Windows documentada. Ese 248 es un registro histórico y no se
reutiliza como resultado nuevo.

Validación nueva de esta documentación de la semana 3 (9 de diciembre de 2026):
`npm.cmd test -- --test-concurrency=4` terminó con 248 pruebas, 248 correctas, 0
fallos, 0 omitidas y 0 canceladas, en 38954 ms. `git diff --check` no mostró
errores (solo avisos de conversión LF/CRLF de Git) y el JSON de evidencias es
válido. No se ejecutó PostgreSQL, Docker, Gmail ni Cloud por ser un cambio
exclusivamente documental.

Los conteos por PR son registros históricos de revisión y no se suman entre sí.
Las validaciones y las CI se diferencian: una CI en `success` o `failure` es el
estado publicado por GitHub en un head concreto, no una ejecución local nueva.

## Límites

- El corte documental es el 9 de diciembre de 2026. No se declara cerrado el plazo
  del Sprint 3 (10 de diciembre) ni redactada la memoria final.
- No se inventan tarjetas, identificadores, estimaciones ni horas de DoneTonic.
  No se exige ni se recrea DoneTonic.
- No se rehacen los sprints 1 y 2 ni se cambian sus fechas; se conservan sus
  cortes históricos.
- No se afirma una dispensa del profesorado para artefactos obligatorios.
- Los conteos de publicaciones miden actividad, no calidad, horas, cobertura ni
  cumplimiento de toda la rúbrica.
