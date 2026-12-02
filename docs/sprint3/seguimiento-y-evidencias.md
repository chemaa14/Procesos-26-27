# Seguimiento y evidencias — Sprint 3

Estado de las fuentes: 2 de diciembre de 2026, Europe/Madrid.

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
| Trabajo y seguimiento del Sprint 3 | Paquetes, tareas y su estado | [semana-1.md](semana-1.md) y [semana-2.md](semana-2.md) |
| Evidencias | Issues, PR, commits, CI y capturas fechadas | GitHub y este documento |

Las etiquetas `S3-EXT`, `S3-REC`, `S3-TRA`, `S3-LOG`, `S3-REV` y `S3-DOC` son
paquetes lógicos del seguimiento, no identificadores de DoneTonic ni formatos
`#P` o `#T`. No se pide recrear PBI ni tareas en DoneTonic.

## Matriz de alcance y seguimiento

| Paquete | Contenido | Estado al corte | Criterio para cerrar | Evidencia |
|---|---|---|---|---|
| S3-EXT | Aportaciones externas de las semanas 1 y 2 | En progreso | Participación publicada y seguida hasta el 10 de diciembre | [semana-1.md](semana-1.md), [semana-2.md](semana-2.md) |
| S3-REC | Recuperación de contraseña: issue #25, PR #26 y migración 008 | Integrado | Evidencia enlazada | README y [issue #25](issue-25-recuperacion-password.md) |
| S3-TRA | Tráiler: issue #31 y PR #32 | Integrado (merge `f0f4af7`) | Evidencia enlazada | [semana-2.md](semana-2.md) |
| S3-LOG | Logos de proveedores: PR #23 | Integrado | Evidencia enlazada | README |
| S3-REV | Revisión de feedback: PR #27 y PR #30 | En progreso | Fallos corregidos y CI en verde, o cierre razonado | [semana-2.md](semana-2.md) |
| S3-DOC | Documentación y artefactos: semanas y memoria final | En progreso | Documentos publicados y memoria cerrada | Este documento |

## Aportaciones externas y feedback

Las cuatro publicaciones externas de la semana 2 son del 1 de diciembre de 2026:
issue #57 y PR #58 de Tablero, issue #39 de Procesos2627 y PR #61 de Querencia.
Al corte del 2 de diciembre, las dos issues y las dos PR están abiertas; ninguna
PR está integrada. No se afirma una integración externa.

- Issue #57: <https://github.com/Luis-Lorenzo/Tablero/issues/57>
- PR #58: <https://github.com/Luis-Lorenzo/Tablero/pull/58>
- Issue #39: <https://github.com/laura080504/Procesos2627/issues/39>
- PR #61: <https://github.com/JoseJavierML/Querencia/pull/61>

El feedback propio sobre PR entrantes y la aceptación del PR #32 son gestión en
CineMatch, no aportaciones externas. Se conservan los resultados ya registrados:
CI y merge `f0f4af7` del PR #32, y los pendientes del PR #27 y del PR #30. El PR
#30 sigue abierto, con el fallo reproducido y CI en `action_required`, y no es una
recomendación personalizada. La PR #61 de Querencia mantiene pendiente contrastar
sus 7 fallos de `userModel.test.js`. Se conservan como evidencia la
[CI del PR #32](https://github.com/chemaa14/Procesos-26-27/actions/runs/45886997141)
y la [CI de `main` tras la fusión](https://github.com/chemaa14/Procesos-26-27/actions/runs/46858083356),
ambas correctas.

Como plan futuro, no ejecutado en esta tarea, la semana 3 propone publicar
aportaciones los días 3, 4, 7 y 9 de diciembre, seguir las PR abiertas y cerrar la
documentación el 10 de diciembre. La revisión final del sprint es el 11 de
diciembre.

## Artefactos y GitHub

| Fuente | Utilidad | Límite |
|---|---|---|
| [Pulse](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/using-pulse-to-view-a-summary-of-repository-activity) | Resume issues, PR y commits por periodo (por defecto, 7 días) para la actividad de CineMatch y la gestión del feedback. | No cubre todas las aportaciones del alumno a otros repos, no es un burndown ni mide horas, cobertura o calidad. Enlace al [Pulse del repositorio](https://github.com/chemaa14/Procesos-26-27/pulse), sin afirmar que se haya abierto hoy. |
| [Projects Insights](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/about-insights-for-projects) | Ofrece gráficos históricos y Burnup sobre los elementos de un Project; es distinto de Insights del repositorio. | Uso opcional y solo si los datos y el periodo corresponden de verdad; crear un Project ahora no demuestra seguimiento original ni supone acceso, existencia o plan de cuenta. |

Artefactos propuestos para el cierre del Sprint 3:

- Tabla de aportaciones por semana con URL, autor, fecha y estado al corte.
- Matriz función o tarea → issue → PR → commit → CI → evidencia.
- Cronología de publicaciones y revisiones, y comparación entre plan y realizado.
- Capturas fechadas de PR, comentarios, CI y fusiones, y de la carga
  retrospectiva en DoneTonic (#P32).

### Gráfico propuesto

«Aportaciones externas publicadas acumuladas»: unidad, número de aportaciones;
zona Europe/Madrid; un registro por issue o PR propia en repositorios de
compañeros. No se cuentan commits, merges ni feedback propio, ni se duplica una
aportación entre semanas. No se suman pruebas de ramas distintas. No se estiman
horas ni se dibuja una línea ideal retroactiva. Un gráfico de actividad o conteos
no es un burndown de horas o alcance pendiente. No se genera todavía el gráfico ni
un archivo CSV: se documenta como propuesta para el cierre.

## Definición de done

- Aportación publicada: issue útil con reproducción y resultado esperado, o PR
  pequeña con regresión y resultados honestos. La aceptación externa no es
  requisito para considerarla publicada.
- Integración en el producto: diff revisado, CI en verde, plazo mínimo de 48
  horas, migración aplicada si corresponde y validación real registrada.
- Documentación: publicada mediante PR y aceptada; no basta con redactarla en
  local.

## Registro de validación

Se conserva el registro real ya verificado durante esta tarea documental:
`npm.cmd test -- --test-concurrency=4` terminó con 248 de 248 pruebas correctas y
la incidencia inicial `ENOBUFS` de Windows quedó documentada. Este ajuste de
texto no repite pruebas ni Docker y no afirma nuevas ejecuciones. Los conteos por
PR son registros históricos de revisión y no se suman entre sí.

## Límites

- El corte documental es el 2 de diciembre de 2026; no se declara cerrado el
  Sprint 3 ni se anticipan resultados de la semana 3.
- No se inventan tarjetas, identificadores, estimaciones ni horas de DoneTonic.
- No se rehacen los sprints 1 y 2 ni se cambian sus fechas.
- No se afirma una dispensa del profesorado para artefactos obligatorios.
