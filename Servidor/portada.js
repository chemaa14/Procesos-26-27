import { normalizarPagina, parametrosDescubrir, plataformasDe, REGION_SUGERENCIA } from "./sugerencia-pelicula.js";

// Películas que se ven al entrar, sin buscar: las incluidas en las plataformas
// de la cuenta y las que TMDB sitúa en los cines de España.
export const PELICULAS_POR_FILA = 12;

const presentar = ({ id, titulo, anio, cartel }) => ({ id, titulo, anio, cartel });

export function crearServicioPortada(adaptador, preferencias) {
  const consultar = async (ruta, parametros) =>
    normalizarPagina(await adaptador.consultar(ruta, parametros)).peliculas;

  return Object.freeze({
    async obtener(usuarioId) {
      const plataformas = plataformasDe(await preferencias.obtener(usuarioId));
      const consultas = [["cartelera", consultar("/movie/now_playing",
        { language: "es-ES", region: REGION_SUGERENCIA, page: 1 })]];
      if (plataformas.length) {
        consultas.unshift(["plataformas", consultar("/discover/movie", parametrosDescubrir(plataformas, {}, 1))]);
      }

      const resultados = await Promise.allSettled(consultas.map(([, consulta]) => consulta));
      // Si falla una fila se enseña la otra; si fallan todas, es un error.
      if (resultados.every(({ status }) => status === "rejected")) throw resultados[0].reason;

      const vistas = new Set(), filas = [];
      resultados.forEach(({ status, value }, indice) => {
        if (status === "rejected") return;
        const peliculas = value.filter(({ id }) => !vistas.has(id) && vistas.add(id)).slice(0, PELICULAS_POR_FILA);
        if (peliculas.length) filas.push({ tipo: consultas[indice][0], peliculas: peliculas.map(presentar) });
      });
      return {
        region: REGION_SUGERENCIA,
        conPlataformas: plataformas.length > 0,
        incompleta: resultados.some(({ status }) => status === "rejected"),
        filas
      };
    }
  });
}
