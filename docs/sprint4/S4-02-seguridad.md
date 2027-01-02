# S4-02 — Refuerzo de seguridad

Revisión del 30 de diciembre de 2026, rama `sprint4/h1-seguridad`. Se leyó el código
y se reprodujeron ataques contra una **copia local** con PostgreSQL desechable y correo
simulado. No se atacó la web publicada; en ella solo se consultaron cabeceras y cookies.

## Debilidades confirmadas y corregidas

| # | Gravedad | Ataque reproducido | Antes | Ahora |
|---|---|---|---|---|
| 1 | Alta | Registrar el correo de otra persona y esperar a que pulse el enlace | El atacante entraba con su contraseña; la dueña no podía registrarse (409) | Confirmar exige la contraseña del registro; un registro nuevo sustituye al pendiente; Google adopta la cuenta pendiente y borra la contraseña ajena |
| 2 | Alta | 12 inicios de sesión a la vez, sin cuenta | De 74 a 611 MB de memoria | 343 MB: dos cálculos simultáneos y cola de 40; después, 503 |
| 3 | Alta | 30 contraseñas seguidas contra una cuenta | 30 intentos atendidos | 10 atendidos y 20 respuestas 429 |
| 4 | Media | Registrar un correo para saber si tiene cuenta | 409 `EMAIL_DUPLICADO` | Misma respuesta 202 en ambos casos |
| 5 | Media | Cronometrar la recuperación de contraseña | 852 ms si existe, 5 ms si no | Unos 3 s en ambos casos |
| 6 | Media | Incrustar la web en otra página o inyectar contenido | Sin CSP, `X-Frame-Options`, HSTS ni `Referrer-Policy` | Cabeceras en todas las respuestas; CSP sin `unsafe-*` |
| 7 | Media | Provocar correos, accesos con Google o consultas a TMDB en bucle | Solo límite de correo por cuenta y global | Límites por IP y por usuario |
| 8 | Baja | Carácter nulo en correo o nombre; URL `//` | Error 500 | 400, 401 o 404 |
| 9 | Baja | Nombre de 15 000 caracteres o con marcas de texto invertido | Aceptado | Máximo 80 y sin caracteres ocultos; correo, máximo 254 |
| 10 | Baja | Contraseña `12345678` | Aceptada | Rechazadas las más comunes, al registrar y al restablecer |
| 11 | Baja | Registro sin `X-CineMatch`; peticiones a cuentagotas | Aceptado; 5 minutos | 403; 30 segundos |

## Lo que ya resistía

Inyección SQL, tipos inesperados, alta con rol de administrador, borrar o consultar
cuentas ajenas, listado de usuarios sin rol, borrado sin cabecera propia (CSRF), lectura
de `.env` o del código, y sesión tras cerrar. Tokens guardados como SHA-256, cookie
`HttpOnly`, `SameSite=Lax` y `Secure` (comprobada en la web publicada), textos con
`textContent`. `npm audit`: 0 vulnerabilidades. No se encontraron secretos con formato de
Google, JWT o clave privada en el historial de Git.

## Límites aplicados

| Acción | Máximo |
|---|---|
| Inicio de sesión, por correo e IP | 10 cada 15 minutos; se reinicia al entrar |
| Inicio de sesión, por correo | 50 cada 15 minutos |
| Inicio de sesión, por IP | 100 cada 15 minutos |
| Registro, por IP | 30 por hora |
| Reenvío y recuperación, por IP | 30 por hora |
| Confirmar y restablecer, por IP | 60 por hora |
| Acceso con Google, por IP | 60 cada 15 minutos |
| Recomendaciones y sugerencias, por usuario | 20 por minuto |
| Resto del catálogo, por usuario | 300 por minuto |

Los contadores están en `limites_peticiones` (migración 010), compartidos entre
instancias, con la clave en SHA-256. En Cloud Run (`K_SERVICE`) se usa la última IP de
`X-Forwarded-For`, porque las anteriores las escribe el cliente. Si se añade un
balanceador delante hay que revisar `ipCliente`.

## Cambios que nota el usuario

- Al abrir el enlace de confirmación hay que escribir la contraseña del registro.
- Registro, reenvío y recuperación tardan unos 3 segundos.
- El registro ya no dice si el correo tenía cuenta.

## Riesgos que quedan

- Si Gmail tarda más de 3 segundos, la diferencia de tiempo vuelve a ser visible; el
  límite por IP impide aprovecharla a gran escala.
- Muchas IP a la vez pueden agotar los 50 intentos de una cuenta y bloquear su acceso
  con contraseña hasta 15 minutos. No afecta a Google ni a las sesiones abiertas.
- La baja es lógica (decisión del Sprint 1): se conservan nombre, correo y hash de la
  contraseña. Anonimizarlos es una decisión de producto pendiente.
- `POST /api/prueba/email` sigue pública: pertenece a un ejercicio de la asignatura con
  contrato propio y no accede a datos.
- No hay segundo factor ni aviso de accesos nuevos.
- No se han revisado los permisos IAM de Google Cloud ni se ha hecho una auditoría externa.

## Pruebas

`test/seguridad.test.js`, `integracion/seguridad-postgres.js` y ampliaciones en las
pruebas de registro, confirmación y Google. Resultado del 30 de diciembre: 363 generales
y 26 con PostgreSQL superadas. En navegador local, con TMDB real: registro, confirmación
con contraseña errónea y correcta, acceso y búsqueda, sin bloqueos de la CSP.

Las pruebas que fijaban el comportamiento anterior (409 al duplicar, confirmación solo
con el enlace, Google rechazado ante una cuenta sin confirmar) se cambiaron a propósito.

## Despliegue

1. `sql/010-limites-peticiones.sql`: aplicada en Cloud SQL el 30 de diciembre de 2026
   por el agente, con la sesión y la autorización del alumno. Copia automática previa del
   día 29 a las 15:28 y recuperación a un momento determinado activa. Se comprobó la
   tabla vacía, con dos restricciones y dos índices; la web publicada siguió respondiendo.
   El servidor no arranca si falta la tabla.
2. Permisos concedidos y comprobados:

   ```sql
   GRANT SELECT, INSERT, UPDATE, DELETE
   ON TABLE public.limites_peticiones
   TO cinematch_app;
   ```

3. Tras desplegar, comprobar las cabeceras y que 11 accesos fallidos con distintos
   `X-Forwarded-For` inventados terminan en 429.

`.env`, Secret Manager, OAuth, Cloud Run, permisos de Google Cloud y dependencias: sin
cambios. El CI añade `npm audit` para vulnerabilidades altas.

## Revisión final del 1 de enero de 2027

### Permisos de todas las rutas (S4-02-T06, T129)

`test/permisos.test.js` recorre las 33 combinaciones de ruta y método que exigen sesión:

| Caso | Resultado |
|---|---|
| Sin cookie, cookie inventada, cuenta sin confirmar y cuenta eliminada | 401 en todas |
| Cambios sin `X-CineMatch`, también como administrador | 403 en todos |
| Otra cuenta, normal o administradora, sobre datos privados ajenos | 404 en las listas; el resto usa solo la cuenta de la sesión. Los datos de la primera cuenta no cambian |
| Cuenta normal en rutas de administración | 403 |
| Administrador que pierde el rol con la sesión abierta | 403 desde la petición siguiente |
| Cuerpos, identificadores o consultas no válidos | 400 o 404, sin errores 500 |

No se encontraron fallos. La prueba compara la matriz con el código: si se añade una ruta
y no se incluye, falla. Se comprobó retirando cinco controles y añadiendo una ruta, uno a
uno, en una copia temporal: detectó los seis casos. El mismo día, las 17 rutas de lectura
privadas respondieron 401 sin sesión en la web publicada.

Límites: usa repositorios en memoria y un catálogo simulado; el aislamiento en PostgreSQL
lo cubren los contratos de `integracion/`. Quedan sin sesión a propósito las rutas de
acceso, registro, confirmación, recuperación, estado y la de prueba de correo.

### Dependencias, CI y secretos (S4-02-T07, T130)

- **Dependencias:** `npm audit`, 0 vulnerabilidades. Hay versiones menores nuevas de
  `google-auth-library` (11.4.1) y `nodemailer` (10.6.11). No se actualizan al cierre: no
  corrigen ningún aviso de `npm audit` y afectan al acceso con Google y al correo, que no
  se pueden probar por completo en local.
- **CI:** permisos de solo lectura, sin secretos y con `npm audit`. Ahora la descarga del
  código no conserva el token y solo se ejecuta en `main` y en sus PR; se retiran siete
  ramas del Sprint 1. Última ejecución en `main`, superada:
  [53138318944](https://github.com/chemaa14/Procesos-26-27/actions/runs/53138318944).
- **Secretos:** `.env` nunca se ha versionado y en el historial solo hay valores de ejemplo.
  GitHub tiene activos el análisis de secretos y el bloqueo al subirlos; sin alertas.

Ajustes de GitHub, activados por el alumno y consultados el 2 de enero de 2027:

| Ajuste | Estado |
|---|---|
| Alertas y actualizaciones de seguridad de Dependabot | Activas; 0 alertas |
| Regla «Proteger Main», sin excepciones | Activa: exige PR, sin aprobaciones obligatorias porque hay un solo colaborador, y bloquea forzar el historial |
| Comprobación `pruebas` obligatoria | Pendiente: la regla exige comprobaciones, pero la lista está vacía y todavía no impide integrar con la CI en rojo |
| Impedir el borrado de `main` | Pendiente: no está marcado en la regla |

Resultado: 422 pruebas generales y 44 con PostgreSQL superadas. Sin cambios en `.env`,
Secret Manager, OAuth, Cloud Run, Cloud SQL ni dependencias.
