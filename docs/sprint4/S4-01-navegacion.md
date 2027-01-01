# S4-01-T04 — Navegación por secciones

Reparte la página única en apartados con dirección propia. Se programa en el cliente,
sin migraciones, variables, dependencias ni rutas nuevas de la API.

## Mapa

| Apartado | Dirección | Contenido |
|---|---|---|
| Buscar | `#/buscar` | Buscador, [películas al entrar](S4-01-portada.md) y «¿Qué vemos hoy?»; es la portada |
| Para ti | `#/para-ti` | Tres últimas películas y recomendador |
| Mis listas | `#/listas` | Películas vistas y listas propias |
| Plataformas | `#/plataformas` | Selección de plataformas |
| Mi cuenta | `#/cuenta` | Datos, cierre de sesión y baja |
| Usuarios | `#/admin` | Administración; solo con ese rol |
| Ficha | `#/pelicula/ID` | Ficha, puntuación, listas y reseñas |

## Comportamiento

- Atrás y **Volver** regresan al apartado, la tarjeta y la altura de origen. Una ficha
  abierta desde un enlace directo vuelve a Buscar.
- Sin sesión solo se ve el acceso. Al entrar se respeta la dirección pedida; al salir
  a propósito se olvida. Una dirección desconocida o sin permiso lleva a Buscar.
- Ocultar un apartado no es un control de seguridad: los permisos los aplica el servidor.
- Cambiar de apartado descarta la sugerencia pendiente y lleva el foco al título.
- Los enlaces del correo (`#confirmar=`, `#recuperar=`) se procesan al cargar la página y
  no quedan en el historial.

## Buscador en los huecos de «Para ti»

Cada hueco libre de las tres últimas abre un buscador en el mismo apartado. La película
elegida ocupa ese hueco y se pasa al siguiente libre. Las ya elegidas aparecen
desactivadas y Escape cierra el buscador. Nada se guarda hasta pulsar **Guardar**.

## Evidencia

- `test/navegacion.test.js`, `test/gui-carreras.test.js` y `test/recientes-cliente.test.js`.
- 31/12/2026, en local con TMDB real: menú, ficha, Atrás, recarga, acceso y salida, y
  elección de las tres películas; menú y elección de película con teclado. A 320 px no
  hay desbordamiento horizontal en ningún apartado.
- Integrada con la PR #40 y desplegada el 1 de enero de 2027; el alumno la validó en la web publicada.
