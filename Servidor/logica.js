// Capa de lógica de negocio.
// Recibe la capa de datos; no depende de HTTP ni de la interfaz.
import { ErrorDatos } from "./errores-datos.js";
import { randomUUID } from "node:crypto";
import { esPasswordComun, generarHash, verificarPassword } from "./passwords.js";

// Permite realizar también el cálculo cuando el correo no existe.
// Este valor ficticio nunca permite autenticar a un usuario.
const HASH_FICTICIO =
  `scrypt-v1$${"0".repeat(32)}$${"0".repeat(128)}`;

export class ErrorUsuarios extends Error {
  constructor(codigo, mensaje) {
    super(mensaje);
    this.name = "ErrorUsuarios";
    this.codigo = codigo;
  }
}

// Regla pura: normaliza y valida sin consultar la base de datos.
export function normalizarEmail(email) {
  const invalido = () => new ErrorUsuarios("EMAIL_INVALIDO", "El correo electrónico no es válido.");
  if (typeof email !== "string") throw invalido();
  const normalizado = email.trim().toLowerCase();
  const partes = normalizado.split("@");
  if (partes.length !== 2 || !partes[0] || /\s/.test(normalizado)) {
    throw invalido();
  }
  const dominio = partes[1];
  if (!dominio.includes(".") || dominio.startsWith(".") || dominio.endsWith(".")) {
    throw invalido();
  }
  return normalizado;
}

// Reglas añadidas para las cuentas: PostgreSQL no admite caracteres nulos y un
// correo real no supera los 254 caracteres ni lleva separadores de direcciones.
export function normalizarEmailCuenta(email) {
  const normalizado = normalizarEmail(email);
  if (normalizado.length > 254 || /[\p{Cc}\p{Cf}<>(),;:"\\[\]]/u.test(normalizado)) {
    throw new ErrorUsuarios("EMAIL_INVALIDO", "El correo electrónico no es válido.");
  }
  return normalizado;
}

const MAXIMO_NOMBRE = 80;
// Controles y marcas de dirección que permiten disfrazar un nombre.
const CARACTERES_OCULTOS = /[\p{Cc}\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;

function normalizarNombre(nombre) {
  if (typeof nombre !== "string" || !nombre.trim()) {
    throw new ErrorUsuarios("NOMBRE_INVALIDO", "El nombre es obligatorio.");
  }
  const limpio = nombre.trim();
  if ([...limpio].length > MAXIMO_NOMBRE || CARACTERES_OCULTOS.test(limpio)) {
    throw new ErrorUsuarios("NOMBRE_INVALIDO",
      `El nombre debe tener como máximo ${MAXIMO_NOMBRE} caracteres y ninguno oculto.`);
  }
  return limpio;
}

export class LogicaUsuarios {
  constructor(datos) {
    this.datos = datos;
  }

  async alta({ nombre, email } = {},hash=null) {
    const nombreNormalizado = normalizarNombre(nombre);
    const emailNormalizado = normalizarEmailCuenta(email);

    if (await this.datos.buscarPorEmail(emailNormalizado)) {
      throw new ErrorUsuarios(
        "EMAIL_DUPLICADO",
        "Ya existe un usuario con ese correo."
      );
    }

    const usuario = {
      id: randomUUID(),
      nombre: nombreNormalizado,
      email: emailNormalizado,
      rol: "usuario",
      confirmado: false,
      eliminado: false
    };

    try {
      if (hash !== null) {
        return await this.datos.crearConHash(usuario, hash);
      }

      return await this.datos.guardar(usuario);

    } catch (error) {
      if (error instanceof ErrorDatos && error.codigo === "EMAIL_DUPLICADO") {
        throw new ErrorUsuarios("EMAIL_DUPLICADO", "Ya existe un usuario con ese correo.");
      }
      throw error;
    }
  }

  // Solo recibe perfiles ya verificados por el adaptador de Google del servidor.
  async autenticarGoogle({ sub, email, nombre, emailVerificado } = {}) {
    const denegado = () => new ErrorUsuarios("OAUTH_INVALIDO", "No se pudo iniciar sesión con Google.");
    if (typeof sub !== "string" || !sub.trim() || sub.length > 255 || emailVerificado !== true) throw denegado();
    const existente = await this.datos.buscarPorGoogleSub(sub);
    if (existente) {
      if (existente.eliminado || !existente.confirmado) throw denegado();
      return existente;
    }
    const correo = normalizarEmailCuenta(email);
    // Un nombre raro en Google no debe impedir el acceso: se usa el correo.
    let nombreGoogle = correo;
    try { nombreGoogle = normalizarNombre(nombre); } catch { /* Se queda el correo. */ }
    const conflicto = () => new ErrorUsuarios("OAUTH_CUENTA_EXISTENTE", "Ya existe una cuenta con ese correo. Entra con tu contraseña.");
    const cuentaCorreo = await this.datos.buscarPorEmail(correo);
    if (cuentaCorreo) {
      // Otra petición puede haber creado este mismo sub entre las dos lecturas.
      const concurrente = await this.datos.buscarPorGoogleSub(sub);
      if (concurrente && concurrente.id === cuentaCorreo.id) {
        if (concurrente.eliminado || !concurrente.confirmado) throw denegado();
        return concurrente;
      }
      // Una cuenta sin confirmar no prueba que su autor controle el correo; Google sí.
      // Se adopta y se descarta la contraseña que puso quien la registró.
      const adoptada = cuentaCorreo.confirmado
        ? null
        : await this.datos.adoptarPendienteConGoogle(cuentaCorreo.id, nombreGoogle, sub);
      if (adoptada) return adoptada;
      throw conflicto();
    }
    const usuario = {
      id: randomUUID(), nombre: nombreGoogle,
      email: correo, rol: "usuario", confirmado: true, eliminado: false
    };
    try {
      return await this.datos.crearConGoogle(usuario, sub);
    } catch (error) {
      if (error instanceof ErrorDatos && ["GOOGLE_DUPLICADO", "EMAIL_DUPLICADO"].includes(error.codigo)) {
        // Una alta concurrente del mismo sub debe reutilizar la cuenta, no duplicarla.
        const actual = await this.datos.buscarPorGoogleSub(sub);
        if (actual) {
          if (actual.eliminado || !actual.confirmado) throw denegado();
          return actual;
        }
        throw conflicto();
      }
      throw error;
    }
  }

  async obtener(id) {
    const usuario = await this.datos.buscarPorId(id);

    if (!usuario) {
      throw new ErrorUsuarios(
        "USUARIO_NO_ENCONTRADO",
        "El usuario no existe."
      );
    }

    return usuario;
  }

  async listar() {
    return (await this.datos.listar()).filter(
      (usuario) => !usuario.eliminado
    );
  }

  async estaActivo(id) {
    const usuario = await this.obtener(id);
    return usuario.confirmado && !usuario.eliminado;
  }

  async confirmar(id) {
    const usuario = await this.obtener(id);

    if (usuario.eliminado) {
      throw new ErrorUsuarios(
        "USUARIO_ELIMINADO",
        "No se puede confirmar un usuario eliminado."
      );
    }

    usuario.confirmado = true;
    return await this.datos.guardar(usuario);
  }

  // El actor procede de la sesión; se vuelve a consultar su estado y rol.
  async eliminarConPermisos(id, actorId) {
    const actor = await this.datos.buscarPorId(actorId);
    if (!actor || !actor.confirmado || actor.eliminado) {
      throw new ErrorUsuarios("SESION_INVALIDA", "Se requiere una sesión válida.");
    }
    if (actor.id !== id && actor.rol !== "administrador") {
      throw new ErrorUsuarios("PERMISO_DENEGADO", "No puedes eliminar otra cuenta.");
    }
    await this.eliminar(id);
  }

  async eliminar(id) {
    const usuario = await this.obtener(id);
    usuario.eliminado = true;
    await this.datos.guardar(usuario);
  }

  async registrar({ nombre, email, password } = {}) {
  const nombreNormalizado = normalizarNombre(nombre);
  const emailNormalizado = normalizarEmailCuenta(email);

  if (typeof password === "string" && [...password].length >= 8 &&
      (esPasswordComun(password) || password.trim().toLowerCase() === emailNormalizado)) {
    throw new ErrorUsuarios("PASSWORD_INVALIDA",
      "Esa contraseña es demasiado fácil de adivinar. Elige otra.");
  }

  let hash;

  try {
    hash = await generarHash(password);
  } catch (error) {
    if (
      typeof password !== "string" ||
      [...password].length < 8 ||
      [...password].length > 128
    ) {
      throw new ErrorUsuarios(
        "PASSWORD_INVALIDA",
        "La contraseña debe tener entre 8 y 128 caracteres."
      );
    }

    throw error;
  }

  // Nadie ha demostrado aún que la cuenta pendiente sea suya: el último registro
  // sustituye al anterior, y así nadie puede reservar el correo de otra persona.
  const pendiente = await this.datos.buscarPorEmail(emailNormalizado);
  if (pendiente && !pendiente.confirmado) {
    const actualizado = await this.datos.sustituirPendiente(pendiente.id, nombreNormalizado, hash);
    if (actualizado) return actualizado;
  }

  // alta valida nombre, correo y duplicados antes de guardar.
  return await this.alta({ nombre, email }, hash);

}
async autenticar({ email, password } = {}) {
  const errorAcceso = () => new ErrorUsuarios(
    "CREDENCIALES_INVALIDAS",
    "No se ha podido iniciar sesión con esas credenciales."
  );

  if (typeof email !== "string" || typeof password !== "string") {
    throw errorAcceso();
  }

  let emailNormalizado;
  try {
    emailNormalizado = normalizarEmailCuenta(email);
  } catch (error) {
    if (error instanceof ErrorUsuarios && error.codigo === "EMAIL_INVALIDO") throw errorAcceso();
    throw error;
  }
  const usuario = await this.datos.buscarPorEmail(emailNormalizado);

  const hash = usuario
    ? await this.datos.buscarHashPassword(usuario.id)
    : null;

  const passwordCorrecta = await verificarPassword(
    password,
    hash ?? HASH_FICTICIO
  );

  if (!usuario || !hash || !passwordCorrecta) {
    throw errorAcceso();
  }

  // Consultamos de nuevo porque el estado podría haber cambiado
  // mientras se comprobaba la contraseña.
  const usuarioActual = await this.datos.buscarPorId(usuario.id);

  if (
    !usuarioActual ||
    !usuarioActual.confirmado ||
    usuarioActual.eliminado
  ) {
    throw errorAcceso();
  }

  return usuarioActual;
}


}

