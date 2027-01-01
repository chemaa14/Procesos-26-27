// Capa de comunicación: realiza peticiones HTTP.
// No accede al HTML ni almacena contraseñas o tokens.

export class ErrorAPI extends Error {
  constructor(mensaje, estado, codigo) {
    super(mensaje);
    this.name = "ErrorAPI";
    this.estado = estado;
    this.codigo = codigo;
  }
}

async function realizarPeticion(ruta, {
  metodo = "GET",
  datos
} = {}) {
  const headers = {
    Accept: "application/json"
  };

  if (metodo !== "GET") {
    headers["X-CineMatch"] = "1";
  }

  if (datos !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let respuesta;

  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      ...(datos !== undefined
        ? { body: JSON.stringify(datos) }
        : {})
    });
  } catch {
    throw new ErrorAPI(
      "No se pudo conectar con el servidor. Inténtalo de nuevo.",
      0,
      "ERROR_CONEXION"
    );
  }

  if (respuesta.status === 204 && respuesta.ok) {
    return null;
  }

  let contenido;

  try {
    contenido = await respuesta.json();
  } catch {
    throw new ErrorAPI(
      "El servidor devolvió una respuesta inesperada.",
      respuesta.status,
      "RESPUESTA_INVALIDA"
    );
  }

  if (!respuesta.ok) {
    throw new ErrorAPI(
      typeof contenido?.error === "string"
        ? contenido.error
        : "No se pudo completar la operación.",
      respuesta.status,
      contenido?.codigo
    );
  }

  return contenido;
}

export function obtenerEstadoServidor() {
  return realizarPeticion("/api/health");
}

export async function registrarUsuario({ nombre, email, password }) {
  const resultado = await realizarPeticion("/api/registro", {
    metodo: "POST",
    datos: { nombre, email, password }
  });

  return resultado;
}

export async function iniciarSesion({ email, password }) {
  const resultado = await realizarPeticion("/api/login", {
    metodo: "POST",
    datos: { email, password }
  });

  return resultado.usuario;
}

export async function obtenerSesion() {
  try {
    const resultado = await realizarPeticion("/api/sesion");
    return resultado.usuario;
  } catch (error) {
    // Un 401 significa que no hay una sesión válida.
    // Los errores de conexión sí deben mostrarse al usuario.
    if (error instanceof ErrorAPI && error.estado === 401) {
      return null;
    }

    throw error;
  }
}

export function cerrarSesion() {
  return realizarPeticion("/api/logout", {
    metodo: "POST"
  });
}

export function eliminarMiCuenta() {
  return realizarPeticion("/api/perfil", {
    metodo: "DELETE"
  });
}

export async function listarUsuarios() {
  return (await realizarPeticion("/api/usuarios")).usuarios;
}

export function eliminarUsuario(id) {
  return realizarPeticion(`/api/usuarios/${encodeURIComponent(id)}`, {
    metodo: "DELETE"
  });
}

// El servidor prepara el intento y la cookie; el navegador visita Google.
export async function prepararAccesoGoogle() {
  return (await realizarPeticion("/api/auth/google", { metodo: "POST" })).url;
}

export function confirmarCorreo(token, password) {
  return realizarPeticion("/api/confirmacion", { metodo: "POST", datos: { token, password } });
}
export function reenviarConfirmacion(email) {
  return realizarPeticion("/api/confirmacion/reenviar", { metodo: "POST", datos: { email } });
}

export function solicitarRecuperacion(email) {
  return realizarPeticion("/api/password/solicitar", { metodo: "POST", datos: { email } });
}

export function restablecerPassword(token, password) {
  return realizarPeticion("/api/password/restablecer", {
    metodo: "POST",
    datos: { token, password }
  });
}

export function buscarPeliculas({ titulo, anio, pagina } = {}) {
  const parametros = new URLSearchParams();

  if (titulo !== undefined) parametros.set("titulo", titulo);
  if (anio !== undefined && anio !== null && anio !== "") {
    parametros.set("anio", anio);
  }
  if (pagina !== undefined && pagina !== null) {
    parametros.set("pagina", String(pagina));
  }

  return realizarPeticion(`/api/peliculas?${parametros.toString()}`);
}

export function obtenerDetallePelicula(id) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(id)}`);
}

export function obtenerDisponibilidadPelicula(id) {
  return realizarPeticion(
    `/api/peliculas/${encodeURIComponent(id)}/disponibilidad`
  );
}

export function obtenerPlataformas() {
  return realizarPeticion("/api/plataformas");
}
export function obtenerPreferenciasPlataformas() {
  return realizarPeticion("/api/preferencias/plataformas");
}
export function guardarPreferenciasPlataformas(plataformas) {
  return realizarPeticion("/api/preferencias/plataformas", {
    metodo: "PUT", datos: { plataformas }
  });
}

// Sugerencia aleatoria según las plataformas guardadas (filtros opcionales).
export function obtenerSugerencia(filtros = {}) {
  const parametros = new URLSearchParams();
  for (const clave of ["genero", "duracionMaxima", "valoracionMinima", "excluir"]) {
    const valor = filtros[clave];
    if (valor !== undefined && valor !== null && valor !== "") parametros.set(clave, String(valor));
  }
  const consulta = parametros.toString();
  return realizarPeticion(`/api/sugerencia${consulta ? `?${consulta}` : ""}`);
}

export function obtenerGeneros() {
  return realizarPeticion("/api/generos");
}

export function obtenerPortada() {
  return realizarPeticion("/api/portada");
}

export function obtenerRecientes() {
  return realizarPeticion("/api/recientes");
}
export function guardarRecientes(peliculas) {
  return realizarPeticion("/api/recientes", { metodo: "PUT", datos: { peliculas } });
}
export function pedirRecomendaciones(descripcion, mostradas = []) {
  return realizarPeticion("/api/recomendaciones", { metodo: "POST", datos: { descripcion, mostradas } });
}

export function obtenerValoracion(peliculaId) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(peliculaId)}/valoracion`);
}
export function guardarValoracion(peliculaId, puntuacion) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(peliculaId)}/valoracion`, {
    metodo: "PUT", datos: { puntuacion }
  });
}
export function borrarValoracion(peliculaId) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(peliculaId)}/valoracion`, { metodo: "DELETE" });
}

const rutaLista = id => `/api/listas/${encodeURIComponent(id)}`;

export function obtenerListas() {
  return realizarPeticion("/api/listas");
}
export function crearLista(nombre) {
  return realizarPeticion("/api/listas", { metodo: "POST", datos: { nombre } });
}
export function obtenerLista(id, pagina = 1) {
  return realizarPeticion(`${rutaLista(id)}?pagina=${encodeURIComponent(pagina)}`);
}
export function renombrarLista(id, nombre) {
  return realizarPeticion(rutaLista(id), { metodo: "PUT", datos: { nombre } });
}
export function borrarLista(id) {
  return realizarPeticion(rutaLista(id), { metodo: "DELETE" });
}
export function anadirALista(id, peliculaId) {
  return realizarPeticion(`${rutaLista(id)}/peliculas/${encodeURIComponent(peliculaId)}`, { metodo: "PUT" });
}
export function quitarDeLista(id, peliculaId) {
  return realizarPeticion(`${rutaLista(id)}/peliculas/${encodeURIComponent(peliculaId)}`, { metodo: "DELETE" });
}

export function obtenerResenas(peliculaId, pagina = 1) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(peliculaId)}/resenas?pagina=${encodeURIComponent(pagina)}`);
}
export function guardarResena(peliculaId, { texto, spoilers }) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(peliculaId)}/resena`, {
    metodo: "PUT", datos: { texto, spoilers }
  });
}
// Solo para administradores: el servidor lo comprueba.
export function retirarResena(peliculaId, autorId) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(peliculaId)}/resenas/${encodeURIComponent(autorId)}`, {
    metodo: "DELETE"
  });
}
export function borrarResena(peliculaId) {
  return realizarPeticion(`/api/peliculas/${encodeURIComponent(peliculaId)}/resena`, { metodo: "DELETE" });
}
