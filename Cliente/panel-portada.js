import { obtenerPortada } from "./rest.js";

const FILAS = {
  plataformas: { titulo: "En tus plataformas", nota: "Populares incluidas en tus suscripciones en España." },
  cartelera: { titulo: "En cartelera", nota: "En cines de España, según TMDB." }
};

// Películas que se ven al entrar en Buscar mientras no haya una búsqueda.
export function crearPanelPortada(panel, { estaOcupado, alCaducar, crearTarjeta }) {
  const buscar = id => panel.querySelector(`#${id}`);
  const filas = buscar("filas-portada"), mensaje = buscar("mensaje-portada");
  const reintentar = buscar("reintentar-portada"), aviso = buscar("aviso-plataformas");
  let usuarioId = null, cargando = false;
  let peticion = 0; // Cambiar de cuenta o de plataformas invalida la petición anterior.

  function actualizarControles() {
    const bloqueado = !usuarioId || estaOcupado();
    for (const boton of filas.querySelectorAll("button")) boton.disabled = bloqueado;
    reintentar.disabled = bloqueado || cargando;
    panel.setAttribute("aria-busy", String(cargando));
  }

  function crearFila({ tipo, peliculas }) {
    const textos = FILAS[tipo];
    if (!textos || !Array.isArray(peliculas) || !peliculas.length) return [];
    const seccion = document.createElement("section");
    const titulo = document.createElement("h3"), nota = document.createElement("p"), lista = document.createElement("ul");
    titulo.id = `portada-${tipo}`;
    titulo.textContent = textos.titulo;
    nota.className = "nota-seccion";
    nota.textContent = textos.nota;
    lista.className = "fila-portada";
    lista.setAttribute("aria-labelledby", titulo.id);
    lista.append(...peliculas.map(pelicula => crearTarjeta(pelicula)));
    seccion.append(titulo, nota, lista);
    return [seccion];
  }

  function escribir(texto, esError = false) {
    mensaje.textContent = texto;
    mensaje.classList.toggle("error", esError);
  }

  async function cargar() {
    const token = ++peticion;
    cargando = true;
    filas.replaceChildren();
    reintentar.hidden = aviso.hidden = true;
    escribir("Cargando películas…");
    actualizarControles();
    try {
      const respuesta = await obtenerPortada();
      if (token !== peticion) return;
      const nuevas = (Array.isArray(respuesta?.filas) ? respuesta.filas : []).flatMap(crearFila);
      filas.replaceChildren(...nuevas);
      aviso.hidden = respuesta?.conPlataformas !== false;
      reintentar.hidden = !respuesta?.incompleta && nuevas.length > 0;
      escribir(!nuevas.length ? "Ahora mismo no hay películas que mostrar. Puedes buscar por título."
        : respuesta.incompleta ? "No se han podido cargar todas las películas." : "");
    } catch (error) {
      if (token !== peticion) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(error.message, true);
      reintentar.hidden = false;
    } finally {
      if (token === peticion) {
        cargando = false;
        actualizarControles();
      }
    }
  }

  reintentar.addEventListener("click", () => {
    if (reintentar.disabled) return;
    mensaje.focus(); // El botón desaparece al reintentar.
    void cargar();
  });

  return {
    actualizarControles,
    recargar() { if (usuarioId) void cargar(); },
    mostrar(visible) { panel.hidden = !visible; },
    cambiarUsuario(usuario) {
      const nuevoId = usuario?.id ?? null;
      if (nuevoId === usuarioId) return;
      usuarioId = nuevoId;
      if (usuarioId) { void cargar(); return; }
      peticion++;
      cargando = false;
      filas.replaceChildren();
      reintentar.hidden = aviso.hidden = true;
      escribir("");
    }
  };
}
