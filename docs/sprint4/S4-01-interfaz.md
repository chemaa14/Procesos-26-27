# S4-01-T03, T06 y T07 — Auditoría, coherencia y accesibilidad de la interfaz

Tareas T114, T117 y T118 de DoneTonic (PBI P37). Revisión del 2 de enero de 2027 sobre
una copia local, con TMDB real y una cuenta ficticia, a 1280 y 320 px de ancho. El mapa
de apartados es el de [S4-01-T04](S4-01-navegacion.md).

## Problemas observados, por prioridad (T114)

| N.º | Prioridad | Problema | Solución |
|---|---|---|---|
| 1 | Alta | En el móvil, el cartel de la ficha llenaba la pantalla y ocultaba título y acciones | Cartel pequeño junto al título |
| 2 | Alta | El borde de los campos tenía un contraste de 2,05 a 2,72 (mínimo 3) | Borde más claro: de 3,79 a 5,02 |
| 3 | Alta | La ficha saltaba del encabezado H1 al H3 | Jerarquía H1, H2, H3 y H4 |
| 4 | Media | «Conexión correcta» y «Sesión iniciada» ocupaban un bloque fijo en cada pantalla | Lo habitual solo se anuncia al lector de pantalla; los errores y avisos siguen viéndose |
| 5 | Media | El menú ocupaba tres filas a 320 px | Dos filas de tres |
| 6 | Media | El título de cada apartado salía en un recuadro, como si fuera un botón | Subrayado, solo cuando el navegador muestra el foco |
| 7 | Media | «Ver tráiler» y «La he visto» tenían alturas distintas y estaban sueltos antes de los datos | Juntos, tras año, duración y géneros |
| 8 | Media | El logotipo de Google mostraba un marco cuadrado dentro del botón | Solo la G oficial, sin modificarla |
| 9 | Media | Los carteles llevaban un marco interior que los reducía | Cartel a sangre en todas las tarjetas |
| 10 | Media | Un botón principal desactivado parecía activo | Aspecto apagado propio |
| 11 | Media | Borrar una reseña o un usuario no se distinguía de una acción normal | Estilo de peligro común |
| 12 | Baja | «Hazlo en Mis listas» no era un enlace | Enlace al apartado |
| 13 | Baja | Dos enlaces de TMDB medían menos de 44 px | Área ampliada |
| 14 | Baja | La tabla de usuarios no se podía desplazar con el teclado | Región con nombre que recibe el foco |
| 15 | Baja | Con colores forzados se perdía qué estaba seleccionado | Borde del sistema |

## Antes y después (T117)

| Pantalla | Antes | Después |
|---|---|---|
| Acceso, 1280 px | [captura](evidencias/t114-antes-acceso-1280.jpg) | [captura](evidencias/t117-despues-acceso-1280.jpg) |
| Buscar, 1280 px | [captura](evidencias/t114-antes-buscar-1280.jpg) | [captura](evidencias/t117-despues-buscar-1280.jpg) |
| Ficha, 1280 px | [captura](evidencias/t114-antes-ficha-1280.jpg) | [captura](evidencias/t117-despues-ficha-1280.jpg) |
| Para ti, 1280 px | [captura](evidencias/t114-antes-para-ti-1280.jpg) | [captura](evidencias/t117-despues-para-ti-1280.jpg) |
| Buscar, 320 px | [captura](evidencias/t114-antes-buscar-320.jpg) | [captura](evidencias/t117-despues-buscar-320.jpg) |
| Ficha, 320 px | [captura](evidencias/t114-antes-ficha-320.jpg) | [captura](evidencias/t117-despues-ficha-320.jpg) |

## Lista de comprobación por pantalla (T118)

Comprobación automática en el navegador, a 320 y 1280 px.

| Pantalla | Sin desborde | Controles de 44 px | Texto con contraste 4,5 | Encabezados en orden |
|---|---|---|---|---|
| Buscar | Sí | Sí | Sí | Sí |
| Para ti | Sí | Sí | Sí | Sí |
| Mis listas | Sí | Sí | Sí | Sí |
| Plataformas | Sí | Sí | Sí | Sí |
| Mi cuenta | Sí | Sí | Sí | Sí |
| Usuarios | Sí | Sí | Sí | Sí |
| Ficha | Sí | Sí | Sí | Sí |

- **Acceso:** sin desborde a 320 px y encabezados en orden tras los cambios; el tamaño de
  los controles y el contraste se midieron antes de ellos, a 1280 px, sin fallos.
- **Controles de 44 px:** no se miden los enlaces dentro de un párrafo ni las casillas,
  que se pulsan también por su etiqueta.
- **Teclado:** comprobados el inicio de sesión completo y el foco visible en las acciones
  de la ficha. El resto de recorridos se comprobó en T115 y T116.
- **Movimiento reducido:** la hoja de estilos ya anulaba animaciones y transiciones; se ha
  revisado la regla, sin probarla con el ajuste del sistema activado.

## Límites

- No se ha probado con un lector de pantalla, ni en un teléfono físico, ni con colores
  forzados. Las medidas proceden de un solo navegador, con tamaños emulados.
- Sin cambios en la API, la base de datos, las variables ni Google Cloud.
