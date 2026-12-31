import { urlCartelSegura } from "./catalogo.js";

export const TOTAL_RECIENTES = 3;

function leerPelicula(dato) {
  if (!Number.isInteger(dato?.id) || dato.id < 1) {
    throw new Error("El servidor devolvió unas películas no válidas.");
  }
  return {
    id: dato.id,
    titulo: typeof dato.titulo === "string" ? dato.titulo : null,
    anio: Number.isInteger(dato.anio) ? dato.anio : null,
    cartel: urlCartelSegura(dato.cartel)
  };
}

function leerRespuesta(respuesta) {
  const lista = respuesta?.peliculas;
  if (!Array.isArray(lista) || ![0, TOTAL_RECIENTES].includes(lista.length)) {
    throw new Error("El servidor devolvió unas películas no válidas.");
  }
  return lista.map(leerPelicula);
}

// Borrador de la selección. Lo guardado solo cambia cuando el servidor lo confirma.
export function crearEstadoRecientes() {
  let version = 0;
  let guardadas = null;
  let huecos = Array(TOTAL_RECIENTES).fill(null);

  const ids = lista => lista.map(pelicula => pelicula?.id ?? null);
  const rellenar = lista => Array.from({ length: TOTAL_RECIENTES }, (_, i) => lista[i] ?? null);

  return {
    get version() { return version; },
    get cargado() { return guardadas !== null; },
    get huecos() { return [...huecos]; },
    get completa() { return huecos.every(Boolean); },
    get hayGuardadas() { return Boolean(guardadas?.length); },
    get cambios() {
      return guardadas !== null && ids(huecos).join() !== ids(rellenar(guardadas)).join();
    },
    vigente(token) { return token === version; },
    reiniciar() { version++; guardadas = null; huecos = rellenar([]); },
    recibir(token, respuesta) {
      if (token !== version) return false;
      guardadas = leerRespuesta(respuesta);
      huecos = rellenar(guardadas);
      return true;
    },
    // Ocupa el hueco pedido si sigue libre; si no, el primero, para conservar las posiciones.
    anadir(dato, indice = null) {
      if (guardadas === null) return "sin-cargar";
      const pelicula = leerPelicula(dato);
      if (huecos.some(hueco => hueco?.id === pelicula.id)) return "repetida";
      const libre = huecos[indice] === null ? indice : huecos.indexOf(null);
      if (libre === -1) return "completa";
      huecos[libre] = pelicula;
      return "anadida";
    },
    quitar(indice) { if (guardadas !== null) huecos[indice] = null; },
    deshacer() { if (guardadas !== null) huecos = rellenar(guardadas); },
    prepararGuardado() { return { version, ids: ids(huecos) }; },
    confirmar(solicitud, respuesta) {
      if (solicitud.version !== version) return false;
      const confirmadas = leerRespuesta(respuesta);
      if (ids(confirmadas).join() !== solicitud.ids.join()) {
        throw new Error("El servidor no confirmó la selección enviada.");
      }
      guardadas = confirmadas;
      huecos = rellenar(confirmadas);
      return true;
    }
  };
}

export function textoEntendido(entendido) {
  const { generos = [], excluidos = [], directores = [], paises = [], idiomas = [], duracionMaxima, periodo } = entendido ?? {};
  const partes = [];
  if (generos.length) partes.push(generos.join(", "));
  if (excluidos.length) partes.push(`sin ${excluidos.join(" ni ")}`);
  if (directores.length) partes.push(`películas de ${directores.join(" o ")}`);
  if (paises.length) partes.push(`de ${paises.join(" o ")}`);
  if (idiomas.length) partes.push(`en ${idiomas.join(" o ")}`);
  if (duracionMaxima) partes.push(`${duracionMaxima} minutos como máximo`);
  if (periodo?.desde && periodo?.hasta) partes.push(`de ${periodo.desde} a ${periodo.hasta}`);
  else if (periodo?.desde) partes.push(`desde ${periodo.desde}`);
  else if (periodo?.hasta) partes.push(`hasta ${periodo.hasta}`);
  return partes.length ? `Hemos entendido: ${partes.join("; ")}.` : "";
}
