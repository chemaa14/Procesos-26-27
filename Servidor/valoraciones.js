import { ErrorDatos } from "./errores-datos.js";
import { usuarioPreferenciasNoEncontrado, validarUsuarioPreferencias } from "./preferencias-plataformas.js";

export const PUNTUACION_MAXIMA = 10;

export function validarPuntuacion(puntuacion) {
  if (!Number.isInteger(puntuacion) || puntuacion < 1 || puntuacion > PUNTUACION_MAXIMA) {
    throw new ErrorDatos("VALORACION_INVALIDA", "La puntuación debe ser un número entero del 1 al 10.");
  }
  return puntuacion;
}

export function validarCuerpoValoracion(cuerpo) {
  const claves = Object.keys(cuerpo ?? {});
  return validarPuntuacion(claves.length === 1 ? cuerpo.puntuacion : undefined);
}

// Repositorio en memoria con el mismo contrato que el de PostgreSQL.
export class Valoraciones {
  constructor(datosUsuarios) {
    this.datosUsuarios = datosUsuarios;
    this.valoraciones = new Map();
  }

  async deUsuario(usuarioId) {
    validarUsuarioPreferencias(usuarioId);
    const usuario = await this.datosUsuarios.buscarPorId(usuarioId);
    if (!usuario || usuario.eliminado) throw usuarioPreferenciasNoEncontrado();
    if (!this.valoraciones.has(usuarioId)) this.valoraciones.set(usuarioId, new Map());
    return this.valoraciones.get(usuarioId);
  }

  async obtener(usuarioId, peliculaId) {
    return (await this.deUsuario(usuarioId)).get(peliculaId) ?? null;
  }

  async guardar(usuarioId, peliculaId, puntuacion) {
    validarPuntuacion(puntuacion);
    (await this.deUsuario(usuarioId)).set(peliculaId, puntuacion);
    return puntuacion;
  }

  async borrar(usuarioId, peliculaId) {
    (await this.deUsuario(usuarioId)).delete(peliculaId);
  }
}
