import { randomUUID } from "node:crypto";
import { ErrorDatos } from "./errores-datos.js";
import { usuarioPreferenciasNoEncontrado, validarUsuarioPreferencias } from "./preferencias-plataformas.js";

export const NOMBRE_LISTA_MAXIMO = 60;
export const LISTAS_MAXIMAS = 20;
export const PELICULAS_POR_LISTA = 100;
export const PELICULAS_POR_PAGINA = 12;

// Lista fija que tienen todas las cuentas: no se crea, renombra ni borra.
export const LISTA_VISTAS = "vistas";
export const NOMBRE_VISTAS = "Películas vistas";
export const VISTAS_MAXIMAS = 5000;
export const crearListaVistas = peliculas => ({ id: LISTA_VISTAS, nombre: NOMBRE_VISTAS, fija: true, peliculas });

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
// Controles, saltos de línea y marcas que invierten el sentido del texto.
const NO_ADMITIDOS = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u;

export const errorLista = {
  nombre: () => new ErrorDatos("LISTA_INVALIDA",
    `El nombre de la lista debe tener entre 1 y ${NOMBRE_LISTA_MAXIMO} caracteres.`),
  pagina: () => new ErrorDatos("LISTA_INVALIDA", "La página de la lista no es válida."),
  noEncontrada: () => new ErrorDatos("LISTA_NO_ENCONTRADA", "La lista no existe."),
  duplicada: () => new ErrorDatos("LISTA_DUPLICADA", "Ya tienes una lista con ese nombre."),
  demasiadas: () => new ErrorDatos("LISTA_LIMITE", `Puedes tener ${LISTAS_MAXIMAS} listas como máximo.`),
  llena: id => new ErrorDatos("LISTA_LIMITE",
    `Esta lista admite ${id === LISTA_VISTAS ? VISTAS_MAXIMAS : PELICULAS_POR_LISTA} películas como máximo.`),
  fija: () => new ErrorDatos("LISTA_FIJA", `«${NOMBRE_VISTAS}» no se puede renombrar ni borrar.`)
};

export function normalizarNombreLista(valor) {
  if (typeof valor !== "string" || valor.length > 500 || NO_ADMITIDOS.test(valor)) throw errorLista.nombre();
  const nombre = valor.normalize("NFC").trim().replace(/\s+/g, " ");
  if (!nombre || [...nombre].length > NOMBRE_LISTA_MAXIMO) throw errorLista.nombre();
  if (claveNombreLista(nombre) === claveNombreLista(NOMBRE_VISTAS)) throw errorLista.duplicada();
  return nombre;
}

export const claveNombreLista = nombre => nombre.toLowerCase();

export function validarCuerpoLista(cuerpo) {
  if (Object.keys(cuerpo ?? {}).length !== 1) throw errorLista.nombre();
  return normalizarNombreLista(cuerpo.nombre);
}

// Un identificador mal formado se trata como el de una lista que no existe.
export function validarIdLista(id) {
  if (id !== LISTA_VISTAS && (typeof id !== "string" || !UUID.test(id))) throw errorLista.noEncontrada();
}

export function exigirListaPropia(id) {
  if (id === LISTA_VISTAS) throw errorLista.fija();
}

// Repositorio en memoria con el mismo contrato que el de PostgreSQL.
// Las películas se devuelven de la más reciente a la más antigua.
export class Listas {
  constructor(datosUsuarios) {
    this.datosUsuarios = datosUsuarios;
    this.listas = new Map();
    this.vistas = new Map();
  }

  async deUsuario(usuarioId) {
    validarUsuarioPreferencias(usuarioId);
    const usuario = await this.datosUsuarios.buscarPorId(usuarioId);
    if (!usuario || usuario.eliminado) throw usuarioPreferenciasNoEncontrado();
    if (!this.listas.has(usuarioId)) this.listas.set(usuarioId, []);
    return this.listas.get(usuarioId);
  }

  async buscar(usuarioId, id) {
    validarIdLista(id);
    const listas = await this.deUsuario(usuarioId);
    if (id === LISTA_VISTAS) {
      if (!this.vistas.has(usuarioId)) this.vistas.set(usuarioId, crearListaVistas([]));
      return this.vistas.get(usuarioId);
    }
    const lista = listas.find(otra => otra.id === id);
    if (!lista) throw errorLista.noEncontrada();
    return lista;
  }

  copiar(lista) {
    return { ...lista, peliculas: [...lista.peliculas] };
  }

  async listar(usuarioId) {
    return [await this.buscar(usuarioId, LISTA_VISTAS), ...await this.deUsuario(usuarioId)].map(this.copiar);
  }

  async obtener(usuarioId, id) {
    return this.copiar(await this.buscar(usuarioId, id));
  }

  exigirNombreLibre(listas, nombre, id) {
    if (listas.some(otra => otra.id !== id && claveNombreLista(otra.nombre) === claveNombreLista(nombre))) {
      throw errorLista.duplicada();
    }
  }

  async crear(usuarioId, valor) {
    const nombre = normalizarNombreLista(valor);
    const listas = await this.deUsuario(usuarioId);
    if (listas.length >= LISTAS_MAXIMAS) throw errorLista.demasiadas();
    this.exigirNombreLibre(listas, nombre);
    const lista = { id: randomUUID(), nombre, peliculas: [] };
    listas.push(lista);
    return this.copiar(lista);
  }

  async renombrar(usuarioId, id, valor) {
    exigirListaPropia(id);
    const nombre = normalizarNombreLista(valor);
    const lista = await this.buscar(usuarioId, id);
    this.exigirNombreLibre(await this.deUsuario(usuarioId), nombre, id);
    lista.nombre = nombre;
    return this.copiar(lista);
  }

  async borrar(usuarioId, id) {
    exigirListaPropia(id);
    const lista = await this.buscar(usuarioId, id);
    const listas = await this.deUsuario(usuarioId);
    listas.splice(listas.indexOf(lista), 1);
  }

  async anadir(usuarioId, id, peliculaId) {
    const lista = await this.buscar(usuarioId, id);
    if (!lista.peliculas.includes(peliculaId)) {
      const maximo = id === LISTA_VISTAS ? VISTAS_MAXIMAS : PELICULAS_POR_LISTA;
      if (lista.peliculas.length >= maximo) throw errorLista.llena(id);
      lista.peliculas.unshift(peliculaId);
    }
    return this.copiar(lista);
  }

  async quitar(usuarioId, id, peliculaId) {
    const lista = await this.buscar(usuarioId, id);
    lista.peliculas = lista.peliculas.filter(otra => otra !== peliculaId);
    return this.copiar(lista);
  }
}

// Puntuar o reseñar una película, o elegirla entre las tres últimas implica haberla visto.
// Devuelve false si la lista está llena: no debe impedir la acción principal.
export async function marcarVistas(listas, usuarioId, ids) {
  try {
    for (const id of ids) await listas.anadir(usuarioId, LISTA_VISTAS, id);
    return true;
  } catch (error) {
    if (error?.codigo === "LISTA_LIMITE") return false;
    throw error;
  }
}

// Una página de la lista, con los datos reales del catálogo.
export async function completarLista(lista, detalle, paginaPedida = "1") {
  if (!/^[1-9]\d{0,2}$/.test(paginaPedida)) throw errorLista.pagina();
  const total = lista.peliculas.length;
  const totalPaginas = Math.max(1, Math.ceil(total / PELICULAS_POR_PAGINA));
  // Tras quitar películas, la última página puede haber desaparecido.
  const pagina = Math.min(Number(paginaPedida), totalPaginas);
  const ids = lista.peliculas.slice((pagina - 1) * PELICULAS_POR_PAGINA, pagina * PELICULAS_POR_PAGINA);
  const peliculas = await Promise.all(ids.map(async id => {
    try {
      const { titulo, anio, cartel } = await detalle.obtener(String(id));
      return { id, titulo, anio, cartel };
    } catch (error) {
      // Retirada de TMDB: se mantiene para que se pueda quitar de la lista.
      if (error?.codigo === "PELICULA_NO_ENCONTRADA") return { id, titulo: null, anio: null, cartel: null };
      throw error;
    }
  }));
  return { id: lista.id, nombre: lista.nombre, total, pagina, totalPaginas, peliculas };
}
