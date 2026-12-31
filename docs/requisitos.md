# Requisitos documentales

Estado de las fuentes: 9 de diciembre de 2026, Europe/Madrid.

Los identificadores `CM-RF-xx` son propios de esta documentación de CineMatch.
No son identificadores de DoneTonic ni del profesorado, no reproducen su
numeración y no sustituyen a los requisitos de la asignatura. La evidencia se
limita a rutas y pruebas presentes en esta rama.

## Requisitos implementados

| ID | Requisito | Evidencia principal |
|---|---|---|
| CM-RF-01 | Registro local con cuenta pendiente y confirmación por correo. | `test/registro.test.js`, `test/confirmacion.test.js`, `sql/004-confirmacion-correo.sql`. |
| CM-RF-02 | Login, sesión de 8 horas, logout y perfil propio. | `test/autenticacion.test.js`, `test/api-sesiones.test.js`, `test/api-perfil.test.js`. |
| CM-RF-03 | Acceso con Google OAuth/OpenID Connect sin exponer tokens al cliente. | `test/oauth.test.js`, `test/oauth-concurrencia.test.js`, `Servidor/google-oauth.js`. |
| CM-RF-04 | Baja lógica propia y reutilización posterior del correo. | `test/cuentas-reutilizables.test.js`, `sql/005-correos-disponibles.sql`. |
| CM-RF-05 | Roles `usuario` y `administrador` con autorización en servidor. | `test/roles.test.js`, `test/api-usuarios.test.js`, `sql/002-roles.sql`. |
| CM-RF-06 | Búsqueda de películas en TMDB con paginación y contrato normalizado. | `test/api-peliculas.test.js`, `test/busqueda-peliculas.test.js`, `test/catalogo-tmdb.test.js`. |
| CM-RF-07 | Ficha de película con datos normalizados y estados de error. | `test/api-detalle-pelicula.test.js`, `test/detalle-pelicula.test.js`, `test/catalogo-cliente.test.js`. |
| CM-RF-08 | Catálogo de plataformas para España y preferencias por cuenta. | `test/api-preferencias.test.js`, `test/preferencias-plataformas.test.js`, `test/selector-plataformas.test.js`. |
| CM-RF-09 | Disponibilidad en España separada por tipo y sin inventar datos. | `test/api-disponibilidad.test.js`, `test/disponibilidad-pelicula.test.js`, `test/disponibilidad-cliente.test.js`. |
| CM-RF-10 | Recuperación de contraseña local con token de un solo uso. | `test/api-recuperacion.test.js`, `test/recuperacion.test.js`, `test/passwords.test.js`. |
| CM-RF-11 | Logs JSON sin secretos, cookies, tokens ni cuerpos. | `test/actividad.test.js`, `Servidor/actividad.js`. |
| CM-RF-12 | Persistencia PostgreSQL con migraciones 001–006 y 008–013. | `test/estructura.test.js`, `integracion/postgres.js`, `integracion/recuperacion-postgres.js`. |
| CM-RF-13 | Preferencias y disponibilidad con PostgreSQL real. | `integracion/preferencias-postgres.js`, `integracion/api-preferencias-postgres.js`, `integracion/api-disponibilidad-postgres.js`. |
| CM-RF-14 | Interfaz responsive, accesible y sin dependencias de cliente. | Validación manual descrita en el [README](../README.md); no hay pruebas que solo inspeccionen CSS. |
| CM-RF-19 | Tráiler o teaser de YouTube en la ficha con datos de TMDB. | `Servidor/detalle-pelicula.js`, `Cliente/gui.js`, `test/detalle-pelicula.test.js`, `test/api-detalle-pelicula.test.js`. |

## Requisitos pendientes o fuera de alcance

| ID | Requisito | Estado y límite |
|---|---|---|
| CM-RF-15 | Listas personales y su persistencia. | Sprint 4: integrado con la PR #38. Ver [S2-05](sprint4/S2-05-valoraciones-y-listas.md). Las PR #24 y #27 se cerraron sin integrar. |
| CM-RF-16 | Recomendaciones personalizadas de películas. | Sprint 4: integrado mediante el PR #36. Reglas en [S2-04](sprint4/S2-04-recomendador.md). No confundir con la sugerencia aleatoria de película del PR #30 (CM-RF-20). |
| CM-RF-17 | Reseñas y valoraciones. | Valoraciones: integradas en el Sprint 4 con la PR #38 ([S2-05](sprint4/S2-05-valoraciones-y-listas.md)). Reseñas: implementadas en rama, pendientes de integrar ([S2-06](sprint4/S2-06-resenas.md)). No se generan reseñas ni puntuaciones ficticias. |
| CM-RF-18 | Historial de actividad y funciones sociales. | Fuera de alcance; no hay rutas ni tablas asociadas en esta rama. |
| CM-RF-21 | Tres últimas películas vistas por cuenta. | Sprint 4: integrado mediante el PR #36. Ver [S2-03](sprint4/S2-03-peliculas-recientes.md). |
| CM-RF-20 | Sugerencia aleatoria de película. | Sprint 4: integrada mediante el PR #30, con las correcciones de su revisión. Pruebas en `test/sugerencia-pelicula.test.js`, `test/api-sugerencia.test.js`, `test/sugerencia-cliente.test.js` y `test/gui-carreras.test.js`. No es una recomendación personalizada. |

## Criterios de lectura

- Una prueba en `test/` cubre comportamiento en memoria, HTTP o cliente; una
  prueba en `integracion/` requiere PostgreSQL real.
- La presencia de una ruta o tabla no demuestra por sí sola el requisito: se
  exige la prueba o la validación indicada.
- La entrega real de Gmail y el funcionamiento en Cloud Run no están cubiertos
  por la suite. El README registra que esa validación la aporta el responsable
  del proyecto.
- Los requisitos pendientes no se marcan como integrados por existir una rama o
  una PR abierta.
- La sugerencia aleatoria de película del PR #30 no se cuenta como recomendación
  personalizada: elige al azar entre las películas de las plataformas guardadas.
