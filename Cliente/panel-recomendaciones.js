import { guardarRecientes, obtenerRecientes, pedirRecomendaciones } from "./rest.js";
import { proveedorVisible } from "./disponibilidad.js";
import { textoAnio, textoTitulo } from "./catalogo.js";
import { TOTAL_RECIENTES, crearEstadoRecientes, textoEntendido } from "./recientes-estado.js";

// Mismo límite que admite el servidor.
const MOSTRADAS_MAXIMAS = 60;

const crear = (etiqueta, clase, texto) => {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
};

export function crearPanelRecomendaciones(panel, {
  estaOcupado, alCaducar, crearCartel, crearTarjeta, alCambiarRecientes = () => {}, alGuardarRecientes = () => {}
}) {
  const buscar = id => panel.querySelector(`#${id}`);
  const listaRecientes = buscar("lista-recientes"), mensajeRecientes = buscar("mensaje-recientes");
  const guardar = buscar("guardar-recientes"), deshacer = buscar("deshacer-recientes");
  const reintentar = buscar("reintentar-recientes");
  const form = buscar("form-recomendaciones"), descripcion = buscar("descripcion-recomendacion");
  const pedir = buscar("pedir-recomendaciones"), entendido = buscar("entendido-recomendaciones");
  const mensaje = buscar("mensaje-recomendaciones"), lista = buscar("lista-recomendaciones");

  const estado = crearEstadoRecientes();
  let usuarioId = null, cargando = false, guardando = false;
  // Cada petición invalida la anterior; también lo hacen los cambios de preferencias.
  let peticion = 0, pidiendo = false;
  // Lo ya enseñado en esta visita, para que repetir la petición traiga otras.
  let mostradas = [];

  function escribir(elemento, texto, esError = false) {
    elemento.textContent = texto;
    elemento.classList.toggle("error", esError);
  }

  function actualizarControles() {
    const bloqueado = !usuarioId || estaOcupado();
    for (const boton of listaRecientes.querySelectorAll("button")) boton.disabled = bloqueado || guardando;
    for (const boton of lista.querySelectorAll("button")) boton.disabled = bloqueado;
    guardar.disabled = bloqueado || guardando || !estado.completa || !estado.cambios;
    deshacer.disabled = bloqueado || guardando || !estado.cambios;
    reintentar.disabled = bloqueado || cargando;
    descripcion.disabled = bloqueado;
    pedir.disabled = bloqueado || pidiendo;
    form.setAttribute("aria-busy", String(pidiendo));
  }

  function pintarRecientes() {
    listaRecientes.replaceChildren(...estado.huecos.map((pelicula, indice) => {
      const item = crear("li", "reciente");
      const orden = indice === 0 ? "1. La más reciente" : `${indice + 1}.`;
      if (!pelicula) {
        item.append(crear("span", "reciente-orden", orden), crear("span", "reciente-vacia", "Hueco libre"));
        return item;
      }
      // Sin título, TMDB ha retirado la película: se puede sustituir.
      const titulo = pelicula.titulo ? textoTitulo(pelicula.titulo) : "Película retirada del catálogo";
      const datos = crear("div", "reciente-datos");
      const quitar = crear("button", "boton boton-secundario", "Quitar");
      quitar.type = "button";
      quitar.setAttribute("aria-label", `Quitar ${titulo} de tus últimas películas vistas`);
      quitar.addEventListener("click", () => {
        if (quitar.disabled) return;
        estado.quitar(indice);
        escribir(mensajeRecientes, "Busca otra película y pulsa «Añadir a mis 3 últimas» para ocupar el hueco.");
        refrescar();
        mensajeRecientes.focus();
      });
      datos.append(crear("span", "reciente-orden", orden), crear("strong", "", titulo),
        crear("span", "tarjeta-anio", textoAnio(pelicula.anio)), quitar);
      item.append(crearCartel(pelicula.cartel, titulo), datos);
      return item;
    }));
  }

  function refrescar() {
    pintarRecientes();
    actualizarControles();
    alCambiarRecientes();
  }

  function descartarRecomendaciones(aviso = "") {
    const habia = pidiendo || lista.querySelectorAll("li").length > 0;
    peticion++;
    pidiendo = false;
    lista.replaceChildren();
    entendido.textContent = "";
    escribir(mensaje, habia ? aviso : "");
    actualizarControles();
  }

  async function cargarRecientes() {
    if (!usuarioId || cargando) return;
    const token = estado.version;
    cargando = true;
    reintentar.hidden = true;
    escribir(mensajeRecientes, "Recuperando tus últimas películas…");
    actualizarControles();
    try {
      if (!estado.recibir(token, await obtenerRecientes())) return;
      escribir(mensajeRecientes, estado.hayGuardadas ? "" :
        `Busca en el catálogo las ${TOTAL_RECIENTES} últimas películas que has visto y pulsa «Añadir a mis 3 últimas» en cada una.`);
    } catch (error) {
      if (!estado.vigente(token)) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(mensajeRecientes, error.message, true);
      reintentar.hidden = false;
    } finally {
      if (estado.vigente(token)) {
        cargando = false;
        refrescar();
      }
    }
  }

  guardar.addEventListener("click", async () => {
    if (guardar.disabled) return;
    const solicitud = estado.prepararGuardado();
    guardando = true;
    escribir(mensajeRecientes, "Guardando…");
    actualizarControles();
    try {
      if (!estado.confirmar(solicitud, await guardarRecientes(solicitud.ids))) return;
      escribir(mensajeRecientes, "Tus tres últimas películas se han guardado.");
      alGuardarRecientes([...solicitud.ids].reverse());
      descartarRecomendaciones("Has cambiado tus últimas películas. Vuelve a pedir recomendaciones.");
    } catch (error) {
      if (!estado.vigente(solicitud.version)) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(mensajeRecientes, `${error.message} Tu selección sigue pendiente: vuelve a pulsar Guardar.`, true);
    } finally {
      if (estado.vigente(solicitud.version)) {
        guardando = false;
        refrescar();
      }
    }
  });

  deshacer.addEventListener("click", () => {
    if (deshacer.disabled) return;
    estado.deshacer();
    escribir(mensajeRecientes, "Se ha recuperado la última selección guardada.");
    refrescar();
    mensajeRecientes.focus();
  });
  reintentar.addEventListener("click", cargarRecientes);

  function crearRecomendacion(pelicula) {
    const item = crearTarjeta(pelicula);
    item.className = "recomendacion";
    const motivos = crear("ul", "motivos");
    motivos.append(...pelicula.motivos.map(motivo => crear("li", "", motivo)));
    const nombres = pelicula.plataformas.map(plataforma => proveedorVisible(plataforma).nombre).join(", ");
    item.append(motivos, crear("p", "incluida-en", `Incluida en: ${nombres}`));
    return item;
  }

  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (pedir.disabled) return;
    if (!descripcion.value.trim()) {
      escribir(mensaje, "Escribe qué te apetece ver.", true);
      descripcion.focus();
      return;
    }
    if (estado.cambios) {
      escribir(mensaje, "Guarda o deshaz los cambios de tus últimas películas antes de pedir recomendaciones.", true);
      mensaje.focus();
      return;
    }
    descartarRecomendaciones();
    const token = peticion;
    pidiendo = true;
    escribir(mensaje, "Buscando películas para ti…");
    actualizarControles();
    try {
      const respuesta = await pedirRecomendaciones(descripcion.value.trim(), mostradas);
      if (token !== peticion) return;
      entendido.textContent = textoEntendido(respuesta.entendido);
      lista.replaceChildren(...respuesta.peliculas.map(crearRecomendacion));
      const total = respuesta.peliculas.length;
      const nuevas = respuesta.peliculas.map(pelicula => pelicula.id);
      mostradas = [...mostradas.filter(id => !nuevas.includes(id)), ...nuevas].slice(-MOSTRADAS_MAXIMAS);
      escribir(mensaje, respuesta.mensaje ?? `${total} películas recomendadas. Vuelve a pulsar el botón para ver otras.`);
      mensaje.focus();
    } catch (error) {
      if (token !== peticion) return;
      if (error?.estado === 401) { alCaducar(); return; }
      lista.replaceChildren();
      escribir(mensaje, error.message, true);
      mensaje.focus();
    } finally {
      if (token === peticion) {
        pidiendo = false;
        actualizarControles();
      }
    }
  });

  return {
    actualizarControles,
    descartarRecomendaciones,
    contiene: id => estado.huecos.some(pelicula => pelicula?.id === id),
    anadir(pelicula) {
      if (!usuarioId || estaOcupado() || guardando) return;
      const textos = {
        "sin-cargar": "Aún no se han recuperado tus últimas películas.",
        repetida: "Esa película ya está en tu selección.",
        completa: "Ya tienes tres películas. Quita una para poder sustituirla."
      };
      const resultado = estado.anadir(pelicula);
      if (resultado !== "anadida") {
        escribir(mensajeRecientes, textos[resultado], true);
        mensajeRecientes.focus();
        return;
      }
      const faltan = estado.huecos.filter(hueco => !hueco).length;
      escribir(mensajeRecientes, faltan === 0 ? "Ya tienes las tres. Pulsa Guardar para confirmarlas." :
        `Añadida. ${faltan === 1 ? "Falta una película" : `Faltan ${faltan} películas`}.`);
      refrescar();
    },
    cambiarUsuario(usuario) {
      const nuevoId = usuario?.id ?? null;
      if (nuevoId === usuarioId && nuevoId !== null) return;
      usuarioId = nuevoId;
      estado.reiniciar();
      mostradas = [];
      cargando = guardando = false;
      descripcion.value = "";
      reintentar.hidden = true;
      escribir(mensajeRecientes, "");
      descartarRecomendaciones();
      panel.hidden = !usuarioId;
      refrescar();
      if (usuarioId) void cargarRecientes();
    }
  };
}
