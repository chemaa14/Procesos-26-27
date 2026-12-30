import { borrarValoracion, guardarValoracion, obtenerValoracion } from "./rest.js";

const MAXIMA = 10;

function leerPuntuacion(respuesta) {
  const valor = respuesta?.puntuacion;
  if (valor !== null && !(Number.isInteger(valor) && valor >= 1 && valor <= MAXIMA)) {
    throw new Error("El servidor devolvió una puntuación no válida.");
  }
  return valor;
}

// Puntuación propia de la película abierta en la ficha.
export function crearPanelValoracion(zona, { estaOcupado, alCaducar, alPuntuar = () => () => {} }) {
  const buscar = id => zona.querySelector(`#${id}`);
  const grupo = buscar("botones-valoracion"), quitar = buscar("quitar-valoracion");
  const mensaje = buscar("mensaje-valoracion"), reintentar = buscar("reintentar-valoracion");

  let peliculaId = null, puntuacion = null, cargada = false, guardando = false;
  // Cambia con cada ficha: una respuesta atrasada no toca la película siguiente.
  let version = 0;
  let ultimoCambio = Promise.resolve();

  const botones = Array.from({ length: MAXIMA }, (_, i) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-nota";
    boton.textContent = String(i + 1);
    boton.setAttribute("aria-label", `${i + 1} de ${MAXIMA}`);
    boton.addEventListener("click", () => cambiar(i + 1));
    return boton;
  });
  grupo.replaceChildren(...botones);

  function escribir(texto, esError = false) {
    mensaje.textContent = texto;
    mensaje.classList.toggle("error", esError);
  }

  function actualizarControles() {
    const bloqueado = estaOcupado() || !cargada;
    botones.forEach((boton, i) => {
      boton.disabled = bloqueado;
      // aria-disabled conserva el foco del teclado mientras se guarda.
      boton.setAttribute("aria-disabled", String(guardando));
      boton.setAttribute("aria-pressed", String(puntuacion === i + 1));
      boton.classList.toggle("alcanzada", puntuacion !== null && i < puntuacion);
    });
    quitar.hidden = puntuacion === null;
    quitar.disabled = bloqueado;
    quitar.setAttribute("aria-disabled", String(guardando));
    reintentar.disabled = estaOcupado();
  }

  async function cargar() {
    const token = version, id = peliculaId;
    reintentar.hidden = true;
    escribir("Recuperando tu puntuación…");
    actualizarControles();
    try {
      // Si se vuelve a la ficha durante un guardado, se lee después de terminarlo.
      await ultimoCambio;
      if (token !== version) return;
      const recibida = leerPuntuacion(await obtenerValoracion(id));
      if (token !== version) return;
      puntuacion = recibida;
      cargada = true;
      escribir(puntuacion === null ? "Aún no la has puntuado." : `Tu puntuación: ${puntuacion} de ${MAXIMA}.`);
    } catch (error) {
      if (token !== version) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(error.message, true);
      reintentar.hidden = false;
    }
    actualizarControles();
  }

  async function cambiar(nueva) {
    if (!cargada || guardando || estaOcupado() || nueva === puntuacion) return;
    const token = version, id = peliculaId;
    guardando = true;
    const avisar = alPuntuar(id);
    escribir("Guardando…");
    actualizarControles();
    const peticion = nueva === null ? borrarValoracion(id) : guardarValoracion(id, nueva);
    ultimoCambio = peticion.then(() => {}, () => {});
    try {
      const respuesta = await peticion;
      const confirmada = leerPuntuacion(respuesta);
      // El servidor la ha marcado como vista, aunque ya se haya abierto otra ficha.
      if (respuesta.vista === true) avisar();
      if (token !== version) return;
      puntuacion = confirmada;
      escribir(puntuacion === null ? "Has quitado tu puntuación." : `Guardada: ${puntuacion} de ${MAXIMA}.`);
      if (puntuacion === null) botones[0].focus();
    } catch (error) {
      if (token !== version) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(`${error.message} Tu puntuación no ha cambiado.`, true);
    } finally {
      if (token === version) {
        guardando = false;
        actualizarControles();
      }
    }
  }

  quitar.addEventListener("click", () => cambiar(null));
  reintentar.addEventListener("click", cargar);

  function cerrar() {
    version++;
    peliculaId = puntuacion = null;
    cargada = guardando = false;
    zona.hidden = true;
    reintentar.hidden = true;
    escribir("");
    actualizarControles();
  }

  return {
    actualizarControles,
    cerrar,
    abrir(id) {
      cerrar();
      peliculaId = id;
      zona.hidden = false;
      void cargar();
    }
  };
}
