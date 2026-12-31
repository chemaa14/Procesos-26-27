import { ErrorDatos } from "./errores-datos.js";
import { usuarioPreferenciasNoEncontrado, validarUsuarioPreferencias } from "./preferencias-plataformas.js";

export const RESENA_MAXIMA = 2000;
export const RESENAS_POR_PAGINA = 10;

// Controles y marcas que invierten el sentido del texto. Se admiten saltos y tabuladores.
const NO_ADMITIDOS = /[\p{Cs}\p{Zl}\p{Zp}\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
// Espacios y caracteres invisibles: un texto formado solo por ellos está vacío.
const SOLO_INVISIBLES = /^[\s\p{Cf}\u115f\u1160\u2800\u3164\uffa0]*$/u;

export const errorResena = mensaje => new ErrorDatos("RESENA_INVALIDA", mensaje);

export function normalizarTexto(valor) {
  if (typeof valor !== "string") throw errorResena("Escribe el texto de la reseña.");
  const texto = valor.replace(/\r\n?/g, "\n").normalize("NFC").trim().replace(/\n{3,}/g, "\n\n");
  if (NO_ADMITIDOS.test(texto)) throw errorResena("La reseña contiene caracteres no admitidos.");
  if (SOLO_INVISIBLES.test(texto)) throw errorResena("Escribe el texto de la reseña.");
  if ([...texto].length > RESENA_MAXIMA) {
    throw errorResena(`La reseña admite ${RESENA_MAXIMA} caracteres como máximo.`);
  }
  return texto;
}

export function validarCuerpoResena(cuerpo) {
  const claves = Object.keys(cuerpo ?? {}).sort().join();
  if (claves !== "spoilers,texto" || typeof cuerpo.spoilers !== "boolean") {
    throw errorResena("Los datos de la reseña no son válidos.");
  }
  return { texto: normalizarTexto(cuerpo.texto), spoilers: cuerpo.spoilers };
}

export function validarPagina(pagina) {
  if (!/^[1-9]\d{0,4}$/.test(pagina)) throw errorResena("La página de reseñas no es válida.");
  return Number(pagina);
}

// Algunas cuentas de Google tienen el correo como nombre: nunca se publica.
export const autorPublico = nombre => nombre.includes("@") ? "Usuario de CineMatch" : nombre;

export const resenaNoEncontrada = () => new ErrorDatos("RESENA_NO_ENCONTRADA", "Esa reseña ya no existe.");

// Tras borrarse reseñas, la última página puede haber desaparecido.
export function situarPagina(total, pedida) {
  const totalPaginas = Math.max(1, Math.ceil(total / RESENAS_POR_PAGINA));
  return { total, totalPaginas, pagina: Math.min(pedida, totalPaginas) };
}

// Lo único que sale del servidor: ni identificadores de cuenta ni correos.
export const presentar = ({ texto, spoilers, creadaEn, editadaEn }) =>
  ({ texto, spoilers, fecha: creadaEn.toISOString(), editada: editadaEn !== null });

// Repositorio en memoria con el mismo contrato que el de PostgreSQL.
export class Resenas {
  constructor(datosUsuarios) {
    this.datosUsuarios = datosUsuarios;
    this.resenas = [];
  }

  async exigirUsuario(usuarioId) {
    validarUsuarioPreferencias(usuarioId);
    const usuario = await this.datosUsuarios.buscarPorId(usuarioId);
    if (!usuario || usuario.eliminado) throw usuarioPreferenciasNoEncontrado();
    return usuario;
  }

  // La propia va aparte; las demás, de la más reciente a la más antigua.
  // conAutorId añade el identificador que necesita un administrador para retirarlas.
  async listar(usuarioId, peliculaId, paginaPedida = 1, { conAutorId = false } = {}) {
    const usuario = await this.exigirUsuario(usuarioId);
    const visibles = [];
    let propia = null;
    for (const resena of this.resenas.filter(otra => otra.peliculaId === peliculaId)) {
      if (resena.usuarioId === usuarioId) { propia = presentar(resena); continue; }
      const autor = await this.datosUsuarios.buscarPorId(resena.usuarioId);
      if (autor && !autor.eliminado) {
        visibles.unshift({ autor: autorPublico(autor.nombre), ...presentar(resena), ...(conAutorId && { autorId: autor.id }) });
      }
    }
    const situacion = situarPagina(visibles.length, paginaPedida);
    const inicio = (situacion.pagina - 1) * RESENAS_POR_PAGINA;
    return { autor: autorPublico(usuario.nombre), propia, ...situacion,
      resenas: visibles.slice(inicio, inicio + RESENAS_POR_PAGINA) };
  }

  async guardar(usuarioId, peliculaId, { texto: valor, spoilers }) {
    const texto = normalizarTexto(valor);
    await this.exigirUsuario(usuarioId);
    let resena = this.resenas.find(otra => otra.usuarioId === usuarioId && otra.peliculaId === peliculaId);
    if (resena) Object.assign(resena, { texto, spoilers, editadaEn: new Date() });
    else this.resenas.push(resena = { usuarioId, peliculaId, texto, spoilers, creadaEn: new Date(), editadaEn: null });
    return presentar(resena);
  }

  async borrar(usuarioId, peliculaId) {
    await this.exigirUsuario(usuarioId);
    this.resenas = this.resenas.filter(otra => otra.usuarioId !== usuarioId || otra.peliculaId !== peliculaId);
  }

  // Moderación: quien llama comprueba antes que la cuenta es administradora.
  async retirar(autorId, peliculaId) {
    const quedan = this.resenas.filter(otra => otra.usuarioId !== autorId || otra.peliculaId !== peliculaId);
    if (quedan.length === this.resenas.length) throw resenaNoEncontrada();
    this.resenas = quedan;
  }
}
