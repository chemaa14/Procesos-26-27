import { ErrorDatos } from "./errores-datos.js";
import { aplicarCabecerasSeguridad } from "./cabeceras.js";
import { ErrorLimite, LimitesMemoria, ipCliente } from "./limites.js";
import { ErrorServidorOcupado } from "./passwords.js";
import { PreferenciasPlataformas } from "./preferencias-plataformas.js";
import { ErrorPlataformas, validarSeleccionPlataformas } from "./plataformas-tmdb.js";
import { ErrorBusquedaPeliculas } from "./busqueda-peliculas.js";
import { ErrorDetallePelicula, validarId } from "./detalle-pelicula.js";
import { ErrorDisponibilidadPelicula } from "./disponibilidad-pelicula.js";
import { ErrorSugerenciaPelicula, PARAMETROS_SUGERENCIA } from "./sugerencia-pelicula.js";
import { PeliculasRecientes, crearServicioRecientes, validarCuerpoRecientes } from "./peliculas-recientes.js";
import { Valoraciones, validarCuerpoValoracion } from "./valoraciones.js";
import { Listas, completarLista, marcarVistas, validarCuerpoLista } from "./listas.js";
import { Resenas, validarCuerpoResena, validarPagina } from "./resenas.js";
import { ErrorRecomendacion } from "./recomendador.js";
import { ErrorCatalogoTMDB } from "./catalogo-tmdb.js";
import { ErrorConfirmacion } from "./confirmaciones.js";
import { ErrorRecuperacion, MENSAJE_SOLICITUD_RECUPERACION } from "./recuperaciones.js";
import { ErrorOAuth, crearValorOAuth } from "./google-oauth.js";
import { IntentosOAuth } from "./intentos-oauth.js";
import { randomUUID } from "node:crypto";
import { crearRegistroActividad, rutaParaRegistro } from "./actividad.js";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import { DatosUsuarios } from "./datos.js";
import { LogicaUsuarios, ErrorUsuarios, normalizarEmail } from "./logica.js";
import { Sesiones } from "./sesiones.js";

const archivosPublicos = {
  "/": {
    ruta: new URL("../Cliente/index.html", import.meta.url),
    tipo: "text/html; charset=utf-8"
  },
  "/estilos.css": {
    ruta: new URL("../Cliente/estilos.css", import.meta.url),
    tipo: "text/css; charset=utf-8"
  },
  "/google-g.svg": {
    ruta: new URL("../Cliente/google-g.svg", import.meta.url),
    tipo: "image/svg+xml"
  },
  "/gui.js": {
    ruta: new URL("../Cliente/gui.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/rest.js": {
    ruta: new URL("../Cliente/rest.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/preferencias-estado.js": {
    ruta: new URL("../Cliente/preferencias-estado.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
"/selector-plataformas.js": {
    ruta: new URL("../Cliente/selector-plataformas.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/disponibilidad.js": {
    ruta: new URL("../Cliente/disponibilidad.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/catalogo.js": {
    ruta: new URL("../Cliente/catalogo.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/sugerencia.js": {
    ruta: new URL("../Cliente/sugerencia.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/recientes-estado.js": {
    ruta: new URL("../Cliente/recientes-estado.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/panel-recomendaciones.js": {
    ruta: new URL("../Cliente/panel-recomendaciones.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/panel-valoracion.js": {
    ruta: new URL("../Cliente/panel-valoracion.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/panel-listas.js": {
    ruta: new URL("../Cliente/panel-listas.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/buscador-hueco.js": {
    ruta: new URL("../Cliente/buscador-hueco.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/panel-portada.js": {
    ruta: new URL("../Cliente/panel-portada.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/navegacion.js": {
    ruta: new URL("../Cliente/navegacion.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  },
  "/panel-resenas.js": {
    ruta: new URL("../Cliente/panel-resenas.js", import.meta.url),
    tipo: "text/javascript; charset=utf-8"
  }
};

const ESTADOS_DATOS = Object.freeze({
  RECIENTES_INVALIDAS: 400,
  VALORACION_INVALIDA: 400,
  RESENA_INVALIDA: 400,
  RESENA_NO_ENCONTRADA: 404,
  LISTA_INVALIDA: 400,
  PORTADA_INVALIDA: 400,
  LISTA_NO_ENCONTRADA: 404,
  LISTA_DUPLICADA: 409,
  LISTA_FIJA: 409,
  LISTA_LIMITE: 409
});

class ErrorHTTP extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

function responderJSON(respuesta, estado, contenido) {
  respuesta.writeHead(estado, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });

  respuesta.end(JSON.stringify(contenido));
}

function metodoNoPermitido(respuesta, permitidos) {
  respuesta.setHeader("Allow", permitidos);

  return responderJSON(respuesta, 405, {
    error: "Método no permitido."
  });
}

function leerJSON(peticion) {
  const tipo = (peticion.headers["content-type"] || "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (tipo !== "application/json") {
    peticion.resume();
    throw new ErrorHTTP(415, "Debes enviar application/json.");
  }

  return new Promise((resolve, reject) => {
    const fragmentos = [];
    let bytes = 0;
    let excedido = false;

    peticion.on("data", (fragmento) => {
      if (excedido) return;

      bytes += fragmento.length;

      if (bytes > 16 * 1024) {
        excedido = true;
        fragmentos.length = 0;
        reject(new ErrorHTTP(413, "El cuerpo supera los 16 KiB."));
        return;
      }

      fragmentos.push(fragmento);
    });

    peticion.on("end", () => {
      if (excedido) return;

      let contenido;

      try {
        contenido = JSON.parse(
          Buffer.concat(fragmentos).toString("utf8")
        );
      } catch {
        reject(new ErrorHTTP(400, "El JSON no es válido."));
        return;
      }

      if (
        contenido === null ||
        typeof contenido !== "object" ||
        Array.isArray(contenido)
      ) {
        reject(new ErrorHTTP(400, "Debes enviar un objeto JSON."));
        return;
      }

      resolve(contenido);
    });

    peticion.on("error", reject);

    peticion.on("aborted", () => {
      reject(new ErrorHTTP(400, "La petición se ha interrumpido."));
    });
  });
}

const NOMBRE_COOKIE = "cinematch_sesion";
const DURACION_SESION_SEGUNDOS = 8 * 60 * 60;

function leerTokenSesion(peticion) {
  const cookies = (peticion.headers.cookie ?? "")
    .split(";")
    .map(cookie => cookie.trim());

  const coincidencias = cookies.filter(cookie =>
    cookie.startsWith(`${NOMBRE_COOKIE}=`)
  );

  if (coincidencias.length !== 1) {
    return null;
  }

  const token = coincidencias[0].slice(NOMBRE_COOKIE.length + 1);

  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function escribirCookieSesion(respuesta, token, segura) {
  const atributos = [
    `${NOMBRE_COOKIE}=${token ?? ""}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${token ? DURACION_SESION_SEGUNDOS : 0}`
  ];

  if (segura) {
    atributos.push("Secure");
  }

  respuesta.appendHeader("Set-Cookie", atributos.join("; "));
}

const COOKIE_OAUTH = "cinematch_oauth";
function cookieOAuth(respuesta, valor, segura) {
  respuesta.appendHeader("Set-Cookie", `${COOKIE_OAUTH}=${valor ?? ""}; Path=/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=${valor ? 600 : 0}${segura ? "; Secure" : ""}`);
}
function leerCookieOAuth(peticion) {
  const valores = (peticion.headers.cookie ?? "").split(";").map(v => v.trim())
    .filter(v => v.startsWith(`${COOKIE_OAUTH}=`));
  const valor = valores.length === 1 ? valores[0].slice(COOKIE_OAUTH.length + 1) : "";
  return /^[a-f0-9]{64}$/.test(valor) ? valor : null;
}
function redirigirOAuth(respuesta, resultado) {
  respuesta.writeHead(303, {
    Location: `/?oauth=${resultado}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer"
  });
  respuesta.end();
}

function comprobarCabeceraCliente(peticion) {
  if (peticion.headers["x-cinematch"] !== "1") {
    throw new ErrorHTTP(403, "Petición no permitida.");
  }
}

function exigirCamposExactos(cuerpo, campos) {
  const claves = Object.keys(cuerpo);

  if (
    claves.length !== campos.length ||
    claves.some(clave => !campos.includes(clave))
  ) {
    throw new ErrorHTTP(400, "El cuerpo no es válido.");
  }
}

const PARAMETROS_BUSQUEDA = new Set(["titulo", "anio", "pagina"]);

function leerConsultaBusqueda(url) {
  for (const [clave] of url.searchParams) {
    if (!PARAMETROS_BUSQUEDA.has(clave)) {
      throw new ErrorBusquedaPeliculas("ENTRADA_INVALIDA");
    }
  }

  const consulta = {};

  for (const clave of PARAMETROS_BUSQUEDA) {
    const valores = url.searchParams.getAll(clave);

    if (valores.length > 1) {
      throw new ErrorBusquedaPeliculas("ENTRADA_INVALIDA");
    }

    if (valores.length === 1) consulta[clave] = valores[0];
  }

  return consulta;
}

function leerConsultaSugerencia(url) {
  const consulta = {};

  for (const [clave] of url.searchParams) {
    if (!PARAMETROS_SUGERENCIA.includes(clave) || url.searchParams.getAll(clave).length > 1) {
      throw new ErrorSugerenciaPelicula("ENTRADA_INVALIDA");
    }
    consulta[clave] = url.searchParams.get(clave);
  }

  return consulta;
}

const MENSAJE_REGISTRO =
  "Si el correo no tenía cuenta, te hemos enviado un enlace para confirmarla; caduca en 24 horas. Revisa también spam. Si ya tenías cuenta, inicia sesión o recupera tu contraseña. Si no llega nada, solicita otro correo dentro de 60 segundos.";

// Iguala la duración de las respuestas que solo envían correo si la cuenta existe:
// de otro modo, cronometrarlas revela qué correos están registrados.
async function conDuracionMinima(minimoMs, operacion) {
  const [resultado] = await Promise.all([
    operacion(),
    new Promise(resolve => setTimeout(resolve, minimoMs))
  ]);
  return resultado;
}

export function crearAplicacion({
  cookieSegura = process.env.NODE_ENV === "production",
  datos = new DatosUsuarios(),
  google = null,
  confirmaciones = null,
  recuperaciones = null,
  intentosOAuth = new IntentosOAuth(),
  sesiones = new Sesiones({ duracionMs: DURACION_SESION_SEGUNDOS * 1000 }),
  registrarActividad = crearRegistroActividad(),
  limites = new LimitesMemoria(),
  trasProxy = Boolean(process.env.K_SERVICE),
  duracionMinimaCorreoMs = 0,
catalogo = null,
  detalle = null,
  disponibilidad = null,
  plataformas = null,
  preferencias = new PreferenciasPlataformas(datos),
  recientes = new PeliculasRecientes(datos),
  valoraciones = new Valoraciones(datos),
  listas = new Listas(datos),
  resenas = new Resenas(datos),
  recomendaciones = null,
  sugerencias = null,
  portada = null
} = {})
 {

  const logica = new LogicaUsuarios(datos);
  const servicioRecientes = detalle ? crearServicioRecientes(recientes, detalle) : null;



async function exigirUsuario(peticion) {
  const token = leerTokenSesion(peticion);
  const sesion = await sesiones.obtener(token);

  if (!sesion) {
    throw new ErrorHTTP(401, "Se requiere una sesión válida.");
  }

  const usuario = await datos.buscarPorId(sesion.usuarioId);

  if (!usuario || !usuario.confirmado || usuario.eliminado) {
    await sesiones.eliminarDeUsuario(sesion.usuarioId);
    throw new ErrorHTTP(401, "Se requiere una sesión válida.");
  }

  return usuario;
}

  function exigirAdministrador(usuario) {
    if (usuario.rol !== "administrador") {
      throw new ErrorHTTP(403, "Se requiere el rol de administrador.");
    }
  }

  // Corta a quien envía la petición a cuentagotas para ocupar conexiones.
  const servidor = createServer({ requestTimeout: 30000, headersTimeout: 15000 }, async (peticion, respuesta) => {
    aplicarCabecerasSeguridad(respuesta, cookieSegura);
    const limitarIp = regla => limites.exigir(regla, ipCliente(peticion, trasProxy));
    const inicio = performance.now();
    const actividad = { solicitudId: randomUUID(), metodo: peticion.method, ruta: "otra" };
    let evento = "peticion_http";
    let registrado = false;
    respuesta.setHeader("X-Request-Id", actividad.solicitudId);

    function finalizar(interrumpida = false) {
      if (registrado) return;
      registrado = true;
      const estado = respuesta.statusCode;
      let resultado = evento;
      if (interrumpida) resultado = "peticion_interrumpida";
      else if (estado >= 500) resultado = "error_interno";
      else if (actividad.ruta === "/api/login" && estado === 401) resultado = "login_rechazado";
      else if (estado === 429) resultado = "limite_superado";
      else if (estado === 401 || estado === 403) resultado = "acceso_denegado";
      else if (estado >= 400) resultado = "peticion_rechazada";
      try {
        registrarActividad(resultado, {
          ...actividad,
          ...(interrumpida ? {} : { estado }),
          duracionMs: performance.now() - inicio
        });
      } catch { /* Un destino inyectado tampoco debe romper el servidor. */ }
    }
    respuesta.once("finish", () => finalizar());
    respuesta.once("close", () => { if (!respuesta.writableFinished) finalizar(true); });

    try {
      // Se concatena en vez de resolver: "//" no debe interpretarse como otro servidor.
      if (!peticion.url.startsWith("/")) throw new ErrorHTTP(400, "La ruta no es válida.");
      const url = new URL("http://localhost" + peticion.url);
      const ruta = url.pathname;
      actividad.ruta = rutaParaRegistro(ruta);
      const metodo = peticion.method;

      if (ruta === "/api/auth/google") {
        if (metodo !== "POST") return metodoNoPermitido(respuesta, "POST");
        comprobarCabeceraCliente(peticion);
        if (!google) return responderJSON(respuesta, 503, { error: "El acceso con Google aún no está disponible." });
        if (peticion.headers.origin && peticion.headers.origin !== google.origen) {
          throw new ErrorHTTP(403, "Petición no permitida.");
        }
        await limitarIp("googleIp");
        const estado = crearValorOAuth();
        const navegador = crearValorOAuth();
        const intento = { nonce: crearValorOAuth(), verificador: crearValorOAuth() };
        await intentosOAuth.guardar(estado, navegador, intento);
        cookieOAuth(respuesta, navegador, cookieSegura);
        return responderJSON(respuesta, 200, { url: google.generarURL({ estado, ...intento }) });
      }

      if (ruta === "/api/auth/google/callback") {
        if (metodo !== "GET") return metodoNoPermitido(respuesta, "GET");
        cookieOAuth(respuesta, null, cookieSegura);
        try {
          if (!google) throw new ErrorOAuth("OAUTH_INVALIDO", "proveedor_desactivado");
          const estados = url.searchParams.getAll("state");
          const navegador = leerCookieOAuth(peticion);
          if (!navegador) throw new ErrorOAuth("OAUTH_INVALIDO", "cookie_ausente");
          if (estados.length !== 1 || !/^[a-f0-9]{64}$/.test(estados[0])) {
            throw new ErrorOAuth("OAUTH_INVALIDO", "estado_invalido");
          }
          const intento = await intentosOAuth.consumir(estados[0], navegador);
          if (!intento) throw new ErrorOAuth("OAUTH_INVALIDO", "intento_no_valido");
          if (url.searchParams.get("error") === "access_denied") {
            evento = "oauth_rechazado";
            return redirigirOAuth(respuesta, "cancelado");
          }
          const codigos = url.searchParams.getAll("code");
          if (url.searchParams.has("error") || codigos.length !== 1 || !codigos[0] || codigos[0].length > 4096) {
            throw new ErrorOAuth("OAUTH_INVALIDO", "respuesta_google_invalida");
          }
          const perfil = await google.verificar(codigos[0], intento);
          const usuario = await logica.autenticarGoogle(perfil);
          await sesiones.eliminar(leerTokenSesion(peticion));
          const token = await sesiones.crear(usuario.id);
          escribirCookieSesion(respuesta, token, cookieSegura);
          evento = "login_correcto";
          actividad.usuarioId = usuario.id;
          return redirigirOAuth(respuesta, "correcto");
        } catch (error) {
          evento = error instanceof ErrorOAuth || error instanceof ErrorUsuarios ? "oauth_rechazado" : "error_oauth";
          actividad.codigo = error?.codigo;
          actividad.diagnostico = error?.diagnostico;
          return redirigirOAuth(respuesta, error instanceof ErrorUsuarios && error.codigo === "OAUTH_CUENTA_EXISTENTE" ? "cuenta_existente" : "error");
        }
      }

      if (ruta === "/api/prueba/email") {
        if (metodo !== "POST") return metodoNoPermitido(respuesta, "POST");
        try {
          const cuerpo = await leerJSON(peticion);
          return responderJSON(respuesta, 200, { email: normalizarEmail(cuerpo.email) });
        } catch (error) {
          if (error instanceof ErrorHTTP ||
              (error instanceof ErrorUsuarios && error.codigo === "EMAIL_INVALIDO")) {
            return responderJSON(respuesta, 400, { error: "EMAIL_INVALIDO" });
          }
          throw error;
        }
      }

      if (ruta === "/api/health") {
        if (metodo !== "GET") {
          return metodoNoPermitido(respuesta, "GET");
        }

        return responderJSON(respuesta, 200, {
          ok: true,
          aplicacion: "CineMatch"
        });
      }
      
      if (ruta === "/api/confirmacion" || ruta === "/api/confirmacion/reenviar") {
        if (metodo !== "POST") return metodoNoPermitido(respuesta, "POST");
        comprobarCabeceraCliente(peticion);
        if (!confirmaciones) throw new ErrorHTTP(503, "La confirmación por correo no está disponible temporalmente.");
        const cuerpo = await leerJSON(peticion);
        if (ruta === "/api/confirmacion") {
          await limitarIp("enlaceIp");
          await confirmaciones.confirmar(cuerpo.token, cuerpo.password);
          evento = "cuenta_confirmada";
          return responderJSON(respuesta, 200, { mensaje: "Cuenta confirmada. Ya puedes iniciar sesión." });
        }
        await limitarIp("correoIp");
        await conDuracionMinima(duracionMinimaCorreoMs, () => confirmaciones.solicitar(cuerpo.email));
        return responderJSON(respuesta, 200, {
          mensaje: "Si la cuenta está pendiente y no has superado el límite de envíos, recibirás un correo. Revisa también spam. Espera al menos 60 segundos antes de solicitar otro."
        });
      }

      if (ruta === "/api/password/solicitar" || ruta === "/api/password/restablecer") {
        if (metodo !== "POST") return metodoNoPermitido(respuesta, "POST");
        comprobarCabeceraCliente(peticion);
        if (!recuperaciones) {
          throw new ErrorHTTP(503, "La recuperación de contraseña no está disponible temporalmente.");
        }
        if (url.search) {
          throw new ErrorHTTP(400, "Esta ruta no admite parámetros de consulta.");
        }

        const cuerpo = await leerJSON(peticion);

        if (ruta === "/api/password/solicitar") {
          exigirCamposExactos(cuerpo, ["email"]);
          await limitarIp("correoIp");
          await conDuracionMinima(duracionMinimaCorreoMs, () => recuperaciones.solicitar(cuerpo.email));
          evento = "recuperacion_solicitada";
          return responderJSON(respuesta, 202, {
            mensaje: MENSAJE_SOLICITUD_RECUPERACION
          });
        }

        exigirCamposExactos(cuerpo, ["token", "password"]);
        await limitarIp("enlaceIp");
        await recuperaciones.restablecer(cuerpo.token, cuerpo.password);
        evento = "password_restablecida";
        return responderJSON(respuesta, 200, {
          mensaje: "Contraseña actualizada. Inicia sesión con tu nueva contraseña."
        });
      }

      if (url.pathname === "/api/registro") {
          if (peticion.method !== "POST") {
            return metodoNoPermitido(respuesta, "POST");
          }

          comprobarCabeceraCliente(peticion);
          await limitarIp("registroIp");
          const cuerpo = await leerJSON(peticion);

          await conDuracionMinima(duracionMinimaCorreoMs, async () => {
            let usuario;
            try {
              usuario = await logica.registrar({
                nombre: cuerpo.nombre,
                email: cuerpo.email,
                password: cuerpo.password
              });
            } catch (error) {
              // La respuesta es la misma: no revela qué correos tienen cuenta.
              if (error instanceof ErrorUsuarios && error.codigo === "EMAIL_DUPLICADO") return;
              throw error;
            }
            evento = "usuario_registrado";
            actividad.objetivoId = usuario.id;
            try {
              await confirmaciones?.solicitar(usuario.email);
            } catch {
              registrarActividad("error_correo", { codigo: "CORREO_NO_ENVIADO" });
            }
          });
          return responderJSON(respuesta, 202, { mensaje: MENSAJE_REGISTRO });
        }


        if (url.pathname === "/api/login") {
          if (peticion.method !== "POST") {
            return metodoNoPermitido(respuesta, "POST");
          }

          comprobarCabeceraCliente(peticion);

          const cuerpo = await leerJSON(peticion);

          // Los límites van antes de calcular el hash, que es la parte costosa.
          await limitarIp("loginIp");
          const cuenta = typeof cuerpo.email === "string" ? cuerpo.email.trim().toLowerCase() : "";
          const cuentaIp = [cuenta, ipCliente(peticion, trasProxy)];
          await limites.exigir("loginCuentaIp", cuentaIp);
          await limites.exigir("loginCuenta", cuenta);

          const usuario = await logica.autenticar({
            email: cuerpo.email,
            password: cuerpo.password
          });
          await limites.olvidar("loginCuentaIp", cuentaIp);
          await limites.olvidar("loginCuenta", cuenta);

          // Un nuevo login sustituye la sesión anterior de este navegador.
          await sesiones.eliminar(leerTokenSesion(peticion));

          const token = await sesiones.crear(usuario.id);

          escribirCookieSesion(respuesta, token, cookieSegura);
          evento = "login_correcto";
          actividad.usuarioId = usuario.id;

          return responderJSON(respuesta, 200, { usuario });
        }

        if (url.pathname === "/api/sesion") {
          if (peticion.method !== "GET") {
            return metodoNoPermitido(respuesta, "GET");
          }

          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;

          return responderJSON(respuesta, 200, { usuario });
        }

        if (ruta === "/api/plataformas" || ruta === "/api/preferencias/plataformas") {
          const esCatalogo = ruta === "/api/plataformas";
          if (metodo !== "GET" && (esCatalogo || metodo !== "PUT")) {
            return metodoNoPermitido(respuesta, esCatalogo ? "GET" : "GET, PUT");
          }
          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;
          await limites.exigir("catalogoUsuario", usuario.id);
          if (url.search) throw new ErrorDatos("PREFERENCIAS_INVALIDAS", "Las preferencias no son válidas.");
          if (esCatalogo) {
            if (!plataformas) throw new ErrorPlataformas("CATALOGO_NO_CONFIGURADO");
            return responderJSON(respuesta, 200, await plataformas.listar());
          }
          if (metodo === "GET") {
            return responderJSON(respuesta, 200, await preferencias.obtener(usuario.id));
          }
          comprobarCabeceraCliente(peticion);
          const ids = validarSeleccionPlataformas(await leerJSON(peticion));
          if (ids.length) {
            if (!plataformas) throw new ErrorPlataformas("CATALOGO_NO_CONFIGURADO");
            const catalogoES = await plataformas.listar();
            const admitidas = new Set(catalogoES.plataformas.map(p => p.id));
            if (ids.some(id => !admitidas.has(id))) throw new ErrorPlataformas("PLATAFORMA_NO_ADMITIDA");
          }
          return responderJSON(respuesta, 200, await preferencias.guardar(usuario.id, ids));
        }

        if (ruta === "/api/portada") {
          if (metodo !== "GET") return metodoNoPermitido(respuesta, "GET");
          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;
          await limites.exigir("catalogoUsuario", usuario.id);
          if (url.search) throw new ErrorDatos("PORTADA_INVALIDA", "La consulta no es válida.");
          if (!portada) {
            actividad.codigo = "CATALOGO_NO_CONFIGURADO";
            return responderJSON(respuesta, 503, {
              error: "El catálogo no está disponible.",
              codigo: "CATALOGO_NO_CONFIGURADO"
            });
          }
          return responderJSON(respuesta, 200, await portada.obtener(usuario.id));
        }

        if (ruta === "/api/sugerencia" || ruta === "/api/generos") {
          if (metodo !== "GET") {
            return metodoNoPermitido(respuesta, "GET");
          }

          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;

          await limites.exigir("catalogoUsuario", usuario.id);
          if (ruta === "/api/sugerencia") await limites.exigir("recomendarUsuario", usuario.id);

          if (!sugerencias) {
            actividad.codigo = "CATALOGO_NO_CONFIGURADO";
            return responderJSON(respuesta, 503, {
              error: "El catálogo no está disponible.",
              codigo: "CATALOGO_NO_CONFIGURADO"
            });
          }

          if (ruta === "/api/generos") {
            if (url.search) throw new ErrorSugerenciaPelicula("ENTRADA_INVALIDA");
            return responderJSON(respuesta, 200, await sugerencias.listarGeneros());
          }

          // La identidad (y con ella las plataformas) sale de la sesión.
          return responderJSON(
            respuesta,
            200,
            await sugerencias.sugerir(usuario.id, leerConsultaSugerencia(url))
          );
        }

        if (ruta === "/api/recientes" || ruta === "/api/recomendaciones") {
          const esRecientes = ruta === "/api/recientes";
          const permitidos = esRecientes ? ["GET", "PUT"] : ["POST"];
          if (!permitidos.includes(metodo)) {
            return metodoNoPermitido(respuesta, permitidos.join(", "));
          }

          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;
          if (metodo !== "GET") comprobarCabeceraCliente(peticion);
          await limites.exigir(esRecientes ? "catalogoUsuario" : "recomendarUsuario", usuario.id);
          if (url.search) throw new ErrorHTTP(400, "Esta ruta no admite parámetros de consulta.");

          const servicio = esRecientes ? servicioRecientes : recomendaciones;
          if (!servicio) {
            actividad.codigo = "CATALOGO_NO_CONFIGURADO";
            return responderJSON(respuesta, 503, {
              error: "El catálogo no está disponible.",
              codigo: "CATALOGO_NO_CONFIGURADO"
            });
          }

          // La cuenta sale siempre de la sesión, nunca del cuerpo.
          if (metodo === "GET") {
            return responderJSON(respuesta, 200, await servicio.obtener(usuario.id));
          }
          const cuerpo = await leerJSON(peticion);
          if (!esRecientes) return responderJSON(respuesta, 200, await servicio.recomendar(usuario.id, cuerpo));
          const elegidas = await servicio.guardar(usuario.id, validarCuerpoRecientes(cuerpo));
          // De la más antigua a la más reciente, que queda la primera de la lista.
          await marcarVistas(listas, usuario.id, elegidas.peliculas.map(({ id }) => id).reverse());
          return responderJSON(respuesta, 200, elegidas);
        }

        const rutaValoracion = ruta.match(/^\/api\/peliculas\/([^/]+)\/valoracion$/);
        const rutaLista = ruta.match(/^\/api\/listas(?:\/([^/]+)(?:\/peliculas\/([^/]+))?)?$/);

        // «resenas» es la lectura pública; «resena», la gestión de la propia.
        const rutaResena = ruta.match(/^\/api\/peliculas\/([^/]+)\/(resenas?)$/);
        // Moderación: retirar la reseña de otra cuenta, solo para administradores.
        const rutaModeracion = ruta.match(/^\/api\/peliculas\/([^/]+)\/resenas\/([^/]+)$/);

        if (rutaValoracion || rutaLista || rutaResena || rutaModeracion) {
          const [, listaId, peliculaLista] = rutaLista ?? [];
          let permitidos = ["GET", "PUT", "DELETE"];
          if (rutaModeracion) permitidos = ["DELETE"];
          else if (peliculaLista) permitidos = ["PUT", "DELETE"];
          else if (rutaResena) permitidos = rutaResena[2] === "resenas" ? ["GET"] : ["PUT", "DELETE"];
          else if (rutaLista && !listaId) permitidos = ["GET", "POST"];
          if (!permitidos.includes(metodo)) return metodoNoPermitido(respuesta, permitidos.join(", "));

          // La cuenta sale siempre de la sesión: nadie llega a los datos de otra, salvo la moderación.
          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;
          if (metodo !== "GET") comprobarCabeceraCliente(peticion);
          await limites.exigir("catalogoUsuario", usuario.id);
          const admiteConsulta = metodo === "GET" && (listaId || rutaResena);
          if (url.search && !(admiteConsulta && /^\?pagina=\d+$/.test(url.search))) {
            throw new ErrorHTTP(400, "Los parámetros de la consulta no son válidos.");
          }
          if (!detalle) {
            actividad.codigo = "CATALOGO_NO_CONFIGURADO";
            return responderJSON(respuesta, 503, {
              error: "El catálogo no está disponible.",
              codigo: "CATALOGO_NO_CONFIGURADO"
            });
          }

          if (rutaValoracion) {
            const peliculaId = validarId(rutaValoracion[1]);
            let puntuacion = null, vista;
            if (metodo === "PUT") {
              const nueva = validarCuerpoValoracion(await leerJSON(peticion));
              await detalle.obtener(rutaValoracion[1]); // Solo películas que existen.
              vista = await marcarVistas(listas, usuario.id, [peliculaId]);
              puntuacion = await valoraciones.guardar(usuario.id, peliculaId, nueva);
            } else if (metodo === "DELETE") {
              await valoraciones.borrar(usuario.id, peliculaId);
            } else {
              puntuacion = await valoraciones.obtener(usuario.id, peliculaId);
            }
            return responderJSON(respuesta, 200, { puntuacion, vista });
          }

          if (rutaModeracion) {
            exigirAdministrador(usuario);
            await resenas.retirar(rutaModeracion[2], validarId(rutaModeracion[1]));
            evento = "resena_retirada";
            actividad.objetivoId = rutaModeracion[2];
            respuesta.writeHead(204, { "Cache-Control": "no-store" });
            return respuesta.end();
          }

          if (rutaResena) {
            const peliculaId = validarId(rutaResena[1]);
            if (metodo === "GET") {
              const pagina = validarPagina(url.searchParams.get("pagina") ?? "1");
              return responderJSON(respuesta, 200, await resenas.listar(usuario.id, peliculaId, pagina,
                { conAutorId: usuario.rol === "administrador" }));
            }
            if (metodo === "DELETE") {
              await resenas.borrar(usuario.id, peliculaId);
              return responderJSON(respuesta, 200, { propia: null });
            }
            const nueva = validarCuerpoResena(await leerJSON(peticion));
            await limites.exigir("resenaUsuario", usuario.id);
            await detalle.obtener(rutaResena[1]);
            const vista = await marcarVistas(listas, usuario.id, [peliculaId]);
            return responderJSON(respuesta, 200, { propia: await resenas.guardar(usuario.id, peliculaId, nueva), vista });
          }

          if (peliculaLista) {
            const peliculaId = validarId(peliculaLista);
            if (metodo === "DELETE") {
              return responderJSON(respuesta, 200, await listas.quitar(usuario.id, listaId, peliculaId));
            }
            await listas.obtener(usuario.id, listaId); // Antes de consultar el catálogo.
            await detalle.obtener(peliculaLista);
            return responderJSON(respuesta, 200, await listas.anadir(usuario.id, listaId, peliculaId));
          }

          if (!listaId) {
            if (metodo === "GET") return responderJSON(respuesta, 200, { listas: await listas.listar(usuario.id) });
            const nombre = validarCuerpoLista(await leerJSON(peticion));
            return responderJSON(respuesta, 201, await listas.crear(usuario.id, nombre));
          }

          if (metodo === "GET") {
            const lista = await listas.obtener(usuario.id, listaId);
            return responderJSON(respuesta, 200,
              await completarLista(lista, detalle, url.searchParams.get("pagina") ?? "1"));
          }
          if (metodo === "PUT") {
            const nombre = validarCuerpoLista(await leerJSON(peticion));
            return responderJSON(respuesta, 200, await listas.renombrar(usuario.id, listaId, nombre));
          }
          await listas.borrar(usuario.id, listaId);
          respuesta.writeHead(204, { "Cache-Control": "no-store" });
          return respuesta.end();
        }

        const rutaDisponibilidad = ruta.match(
          /^\/api\/peliculas\/([^/]+)\/disponibilidad$/
        );

        if (rutaDisponibilidad) {
          if (metodo !== "GET") {
            return metodoNoPermitido(respuesta, "GET");
          }

          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;

          await limites.exigir("catalogoUsuario", usuario.id);

          if (!disponibilidad) {
            actividad.codigo = "CATALOGO_NO_CONFIGURADO";
            return responderJSON(respuesta, 503, {
              error: "El catálogo no está disponible.",
              codigo: "CATALOGO_NO_CONFIGURADO"
            });
          }

          if (url.search) throw new ErrorDisponibilidadPelicula("ENTRADA_INVALIDA");

          return responderJSON(
            respuesta,
            200,
            await disponibilidad.obtener(rutaDisponibilidad[1], usuario.id)
          );
        }

        const rutaDetalle = ruta.match(/^\/api\/peliculas\/([^/]+)$/);

        if (ruta === "/api/peliculas" || rutaDetalle) {
          if (metodo !== "GET") {
            return metodoNoPermitido(respuesta, "GET");
          }

          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;

          await limites.exigir("catalogoUsuario", usuario.id);

          if (rutaDetalle) {
            if (!detalle) {
              actividad.codigo = "CATALOGO_NO_CONFIGURADO";
              return responderJSON(respuesta, 503, {
                error: "El catálogo no está disponible.",
                codigo: "CATALOGO_NO_CONFIGURADO"
              });
            }

            if (url.search) throw new ErrorDetallePelicula("ENTRADA_INVALIDA");

            const ficha = await detalle.obtener(rutaDetalle[1]);

            return responderJSON(respuesta, 200, ficha);
          }

          if (!catalogo) {
            actividad.codigo = "CATALOGO_NO_CONFIGURADO";
            return responderJSON(respuesta, 503, {
              error: "El catálogo no está disponible.",
              codigo: "CATALOGO_NO_CONFIGURADO"
            });
          }

          const consulta = leerConsultaBusqueda(url);
          const resultado = await catalogo.buscar(consulta);

          return responderJSON(respuesta, 200, resultado);
        }

        if (url.pathname === "/api/logout") {
          if (peticion.method !== "POST") {
            return metodoNoPermitido(respuesta, "POST");
          }

          comprobarCabeceraCliente(peticion);

          const sesionActual = await sesiones.obtener(leerTokenSesion(peticion));
          actividad.usuarioId = sesionActual?.usuarioId;
          evento = "logout";
          await sesiones.eliminar(leerTokenSesion(peticion));
          escribirCookieSesion(respuesta, null, cookieSegura);

          respuesta.writeHead(204, {
            "Cache-Control": "no-store"
          });

          return respuesta.end();
        }

        if (ruta === "/api/perfil") {
          // La identidad se obtiene de la sesión, nunca del cliente.
          const usuario = await exigirUsuario(peticion);
          actividad.usuarioId = usuario.id;

          if (metodo === "GET") {
            return responderJSON(respuesta, 200, { usuario });
          }

          if (metodo === "DELETE") {
            comprobarCabeceraCliente(peticion);

            await logica.eliminarConPermisos(usuario.id, usuario.id);
            evento = "usuario_eliminado";
            actividad.objetivoId = usuario.id;

            // Invalida todas las sesiones de esta cuenta.
            await sesiones.eliminarDeUsuario(usuario.id);

            // Borra también la cookie de este navegador.
            escribirCookieSesion(respuesta, null, cookieSegura);

            respuesta.writeHead(204, {
              "Cache-Control": "no-store"
            });

            return respuesta.end();
          }

        return metodoNoPermitido(respuesta, "GET, DELETE");
      }

      const rutaActivo = ruta.match(
        /^\/api\/usuarios\/([^/]+)\/activo$/
      );

      const rutaUsuario = ruta.match(
        /^\/api\/usuarios\/([^/]+)$/
      );

      if (ruta === "/api/usuarios" || rutaActivo || rutaUsuario) {
        const actor = await exigirUsuario(peticion);
        actividad.usuarioId = actor.id;
        // DELETE permite cuenta propia o administrador. El resto requiere admin.
        if (!(rutaUsuario && metodo === "DELETE")) {
          exigirAdministrador(actor);
        }

        

        if (ruta === "/api/usuarios") {
          if (metodo === "GET") {
            const usuarios = await logica.listar();
            evento = "usuarios_listados";
            return responderJSON(respuesta, 200, { usuarios });
          }

          if (metodo === "POST") {
            comprobarCabeceraCliente(peticion);
            const contenido = await leerJSON(peticion);

            // Solo admitimos los campos necesarios para el alta.
            const usuario = await logica.alta({
              nombre: contenido.nombre,
              email: contenido.email
            });

            evento = "usuario_creado";
            actividad.objetivoId = usuario.id;
            return responderJSON(respuesta, 201, { usuario });
          }

          return metodoNoPermitido(respuesta, "GET, POST");
        }

        if (rutaActivo) {
          if (metodo !== "GET") {
            return metodoNoPermitido(respuesta, "GET");
          }

          const activo = await logica.estaActivo(rutaActivo[1]);
          evento = "estado_consultado";
          actividad.objetivoId = rutaActivo[1];
          return responderJSON(respuesta, 200, { activo });
        }

        if (metodo !== "DELETE") {
          return metodoNoPermitido(respuesta, "DELETE");
        }

        comprobarCabeceraCliente(peticion);
        await logica.eliminarConPermisos(rutaUsuario[1], actor.id);
        evento = "usuario_eliminado";
        actividad.objetivoId = rutaUsuario[1];
        if (actor.id === rutaUsuario[1]) {
          escribirCookieSesion(respuesta, null, cookieSegura);
        }
        await sesiones.eliminarDeUsuario(rutaUsuario[1]);
        
        respuesta.writeHead(204, { "Cache-Control": "no-store" });
        return respuesta.end();
      }

      const archivo = Object.hasOwn(archivosPublicos, ruta)
        ? archivosPublicos[ruta]
        : null;

      if (!archivo) {
        return responderJSON(respuesta, 404, {
          error: "Ruta no encontrada."
        });
      }

      if (metodo !== "GET") {
        return metodoNoPermitido(respuesta, "GET");
      }

      const contenido = await readFile(archivo.ruta);

      respuesta.writeHead(200, {
        "Content-Type": archivo.tipo,
        "Cache-Control": "no-cache"
      });

      respuesta.end(contenido);
    } catch (error) {
      actividad.codigo = error?.codigo ?? error?.code;
      if (respuesta.destroyed || respuesta.writableEnded) return;

      if (error instanceof ErrorLimite || error instanceof ErrorServidorOcupado) {
        const esLimite = error instanceof ErrorLimite;
        respuesta.setHeader("Retry-After", String(esLimite ? error.segundos : 5));
        return responderJSON(respuesta, esLimite ? 429 : 503, { error: error.message, codigo: error.codigo });
      }
      if (error instanceof ErrorPlataformas) {
        const estados = { PLATAFORMAS_RESPUESTA_INVALIDA: 502,
          CATALOGO_NO_CONFIGURADO: 503, PLATAFORMA_NO_ADMITIDA: 400 };
        const estado = estados[error.codigo] ?? 500;
        return responderJSON(respuesta, estado, {
          error: estado === 500 ? "Error interno del servidor." : error.message,
          codigo: estado === 500 ? "ERROR_INTERNO" : error.codigo
        });
      }
      if (error instanceof ErrorDatos && error.codigo === "PREFERENCIAS_INVALIDAS") {
        return responderJSON(respuesta, 400, {
          error: "Las preferencias no son válidas.", codigo: "PREFERENCIAS_INVALIDAS"
        });
      }
      if (error instanceof ErrorDatos && Object.hasOwn(ESTADOS_DATOS, error.codigo)) {
        return responderJSON(respuesta, ESTADOS_DATOS[error.codigo], { error: error.message, codigo: error.codigo });
      }
      if (error instanceof ErrorRecomendacion) {
        return responderJSON(respuesta, ["DESCRIPCION_INVALIDA", "MOSTRADAS_INVALIDAS"].includes(error.codigo) ? 400 : 502, {
          error: error.message, codigo: error.codigo
        });
      }
      if (error instanceof ErrorDatos && error.codigo === "USUARIO_NO_ENCONTRADO") {
        return responderJSON(respuesta, 401, { error: "Se requiere una sesión válida." });
      }

      if (error instanceof ErrorBusquedaPeliculas) {
        const esEntrada = error.codigo === "ENTRADA_INVALIDA";
        return responderJSON(respuesta, esEntrada ? 400 : 502, {
          error: error.message,
          codigo: esEntrada ? "BUSQUEDA_INVALIDA" : "CATALOGO_RESPUESTA_INVALIDA"
        });
      }

      if (error instanceof ErrorDetallePelicula) {
        const estados = {
          ENTRADA_INVALIDA: 400,
          PELICULA_NO_ENCONTRADA: 404,
          RESPUESTA_PROVEEDOR_INVALIDA: 502
        };
        const codigos = {
          ENTRADA_INVALIDA: "DETALLE_INVALIDO",
          PELICULA_NO_ENCONTRADA: "PELICULA_NO_ENCONTRADA",
          RESPUESTA_PROVEEDOR_INVALIDA: "DETALLE_RESPUESTA_INVALIDA"
        };
        const estado = estados[error.codigo] ?? 500;

        return responderJSON(respuesta, estado, {
          error: estado === 500 ? "Error interno del servidor." : error.message,
          codigo: codigos[error.codigo] ?? "ERROR_INTERNO"
        });
      }

      if (error instanceof ErrorDisponibilidadPelicula) {
        const estados = {
          ENTRADA_INVALIDA: 400,
          PELICULA_NO_ENCONTRADA: 404,
          RESPUESTA_PROVEEDOR_INVALIDA: 502
        };
        const codigos = {
          ENTRADA_INVALIDA: "DISPONIBILIDAD_INVALIDA",
          PELICULA_NO_ENCONTRADA: "PELICULA_NO_ENCONTRADA",
          RESPUESTA_PROVEEDOR_INVALIDA: "DISPONIBILIDAD_RESPUESTA_INVALIDA"
        };
        const estado = estados[error.codigo] ?? 500;

        return responderJSON(respuesta, estado, {
          error: estado === 500 ? "Error interno del servidor." : error.message,
          codigo: codigos[error.codigo] ?? "ERROR_INTERNO"
        });
      }

      if (error instanceof ErrorSugerenciaPelicula) {
        const esEntrada = error.codigo === "ENTRADA_INVALIDA";
        return responderJSON(respuesta, esEntrada ? 400 : 502, {
          error: error.message,
          codigo: esEntrada ? "SUGERENCIA_INVALIDA" : "SUGERENCIA_RESPUESTA_INVALIDA"
        });
      }

      if (error instanceof ErrorCatalogoTMDB) {
        const estados = {
          TMDB_TIMEOUT: 504,
          TMDB_LIMITE: 503
        };
        const estado = estados[error.codigo] ?? 502;
        const codigos = {
          TMDB_TIMEOUT: "CATALOGO_TIMEOUT",
          TMDB_LIMITE: "CATALOGO_LIMITE"
        };
        return responderJSON(respuesta, estado, {
          error: estado === 504
            ? "El catálogo tardó demasiado en responder."
            : estado === 503
              ? "El catálogo está limitando las peticiones."
              : "No se pudo consultar el catálogo.",
          codigo: codigos[error.codigo] ?? "CATALOGO_NO_DISPONIBLE"
        });
      }

      if (error instanceof ErrorConfirmacion) {
        return responderJSON(respuesta, error.estado, { error: error.message, codigo: error.codigo });
      }
      if (error instanceof ErrorRecuperacion) {
        return responderJSON(respuesta, error.estado, { error: error.message, codigo: error.codigo });
      }
      if (error instanceof ErrorHTTP) {
        if (error.estado === 413) {
          respuesta.setHeader("Connection", "close");
        }

        return responderJSON(respuesta, error.estado, {
          error: error.message
        });
      }

      if (error instanceof ErrorUsuarios) {
        const estados = {
          NOMBRE_INVALIDO: 400,
          EMAIL_INVALIDO: 400,
          PASSWORD_INVALIDA: 400,
          EMAIL_DUPLICADO: 409,
          USUARIO_NO_ENCONTRADO: 404,
          USUARIO_ELIMINADO: 409,
          CREDENCIALES_INVALIDAS: 401,
          SESION_INVALIDA: 401,
          PERMISO_DENEGADO: 403
        };

        const estado = Object.hasOwn(estados, error.codigo)
          ? estados[error.codigo]
          : 500;

        return responderJSON(respuesta, estado, {
          error: error.message,
          codigo: error.codigo
        });
      }

      responderJSON(respuesta, 500, {
        error: "Error interno del servidor."
      });
    }
  });

  return { servidor, logica };
}

// Importar este archivo desde las pruebas no abre ningún puerto.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const puerto = Number(process.env.PORT || 3000);
  const host = process.env.HOST || "127.0.0.1";

  const { servidor } = crearAplicacion();

  servidor.listen(puerto, host, () => {
    crearRegistroActividad()("servidor_memoria_iniciado", { puerto });
  });
}