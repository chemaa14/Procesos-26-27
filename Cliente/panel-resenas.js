import { borrarResena, guardarResena, obtenerResenas, retirarResena } from "./rest.js";

const MAXIMA = 2000; // Mismo límite que admite el servidor.

const crear = (etiqueta, clase, texto) => {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
};

function leerResena(dato) {
  if (typeof dato?.texto !== "string" || typeof dato.spoilers !== "boolean") {
    throw new Error("El servidor devolvió una reseña no válida.");
  }
  return dato;
}

function textoFecha({ fecha, editada }) {
  const dia = new Date(fecha);
  const texto = Number.isNaN(dia.getTime()) ? "" :
    dia.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  return editada ? `${texto} (editada)` : texto;
}

// Reseña propia y las de otras cuentas sobre la película abierta en la ficha.
export function crearPanelResenas(zona, { estaOcupado, alCaducar, alPublicar = () => () => {} }) {
  const buscar = id => zona.querySelector(`#${id}`);
  const form = buscar("form-resena"), campo = buscar("texto-resena"), spoilers = buscar("spoilers-resena");
  const contador = buscar("contador-resena"), aviso = buscar("aviso-resena");
  const publicar = buscar("publicar-resena"), cancelar = buscar("cancelar-resena");
  const propiaZona = buscar("resena-propia"), propiaContenido = buscar("contenido-resena-propia");
  const editar = buscar("editar-resena"), borrar = buscar("borrar-resena");
  const mensaje = buscar("mensaje-resena"), reintentar = buscar("reintentar-resenas");
  const estado = buscar("estado-resenas"), lista = buscar("lista-resenas");
  const paginas = buscar("paginacion-resenas"), paginaTexto = buscar("pagina-resenas");
  const anterior = buscar("resenas-anterior"), siguiente = buscar("resenas-siguiente");

  let peliculaId = null, propia = null, cargada = false, editando = false, guardando = false;
  let pagina = 1, totalPaginas = 1;
  let botonesRetirar = []; // Solo hay cuando la cuenta es administradora.
  let version = 0; // Cambia con cada ficha.
  let lectura = 0; // Cada página pedida invalida la anterior.
  let ultimoCambio = Promise.resolve();
  // Lo escrito sin publicar se conserva al cambiar de ficha, hasta cambiar de cuenta.
  const borradores = new Map();

  function escribir(elemento, texto, esError = false) {
    elemento.textContent = texto;
    elemento.classList.toggle("error", esError);
  }

  const longitud = () => [...campo.value.trim()].length;

  function actualizarControles() {
    const bloqueado = estaOcupado() || !cargada || guardando;
    for (const control of [campo, spoilers, publicar, cancelar, editar, borrar, ...botonesRetirar]) control.disabled = bloqueado;
    reintentar.disabled = estaOcupado();
    anterior.disabled = bloqueado || pagina <= 1;
    siguiente.disabled = bloqueado || pagina >= totalPaginas;
    contador.textContent = `${longitud()} de ${MAXIMA} caracteres`;
    contador.classList.toggle("error", longitud() > MAXIMA);
  }

  // Un spoiler no se escribe en la página hasta que el lector lo pide.
  function crearContenido(resena) {
    const contenido = crear("div", "resena-contenido");
    if (!resena.spoilers) {
      contenido.append(crear("p", "resena-texto", resena.texto));
      return contenido;
    }
    const boton = crear("button", "boton boton-secundario", "Contiene spoilers. Mostrar");
    boton.type = "button";
    boton.setAttribute("aria-expanded", "false");
    const texto = crear("p", "resena-texto");
    texto.hidden = true;
    boton.addEventListener("click", () => {
      texto.hidden = !texto.hidden;
      texto.textContent = texto.hidden ? "" : resena.texto;
      boton.textContent = texto.hidden ? "Contiene spoilers. Mostrar" : "Ocultar spoilers";
      boton.setAttribute("aria-expanded", String(!texto.hidden));
    });
    contenido.append(boton, texto);
    return contenido;
  }

  function pintarPropia() {
    const borrador = borradores.get(peliculaId);
    const conFormulario = cargada && (propia === null || editando);
    form.hidden = !conFormulario;
    propiaZona.hidden = !cargada || conFormulario;
    cancelar.hidden = !editando;
    publicar.textContent = editando ? "Guardar cambios" : "Publicar reseña";
    campo.value = borrador?.texto ?? propia?.texto ?? "";
    spoilers.checked = borrador?.spoilers ?? propia?.spoilers ?? false;
    propiaContenido.replaceChildren();
    if (propia && !conFormulario) {
      propiaContenido.replaceChildren(crear("p", "resena-fecha", textoFecha(propia)), crearContenido(propia));
    }
    actualizarControles();
  }

  function pintarLista(respuesta) {
    pagina = respuesta.pagina;
    totalPaginas = respuesta.totalPaginas;
    botonesRetirar = [];
    lista.replaceChildren(...respuesta.resenas.map(resena => {
      const item = crear("li", "resena");
      item.append(crear("strong", "resena-autor", resena.autor), crear("p", "resena-fecha", textoFecha(resena)),
        crearContenido(leerResena(resena)));
      if (typeof resena.autorId === "string") {
        const retirar = crear("button", "boton boton-secundario", "Retirar reseña");
        retirar.type = "button";
        retirar.setAttribute("aria-label", `Retirar la reseña de ${resena.autor}`);
        retirar.addEventListener("click", () => retirarAjena(resena));
        botonesRetirar.push(retirar);
        const acciones = crear("div", "acciones-resena");
        acciones.append(retirar);
        item.append(acciones);
      }
      return item;
    }));
    const { total } = respuesta;
    escribir(estado, total === 0 ? "Todavía no hay reseñas de otros usuarios." :
      total === 1 ? "1 reseña de otro usuario" : `${total} reseñas de otros usuarios`);
    paginaTexto.textContent = `Página ${pagina} de ${totalPaginas}`;
    paginas.hidden = totalPaginas <= 1;
  }

  async function cargar(pedida = 1) {
    const token = version, turno = ++lectura, id = peliculaId;
    reintentar.hidden = true;
    escribir(estado, "Cargando reseñas…");
    try {
      // Si se vuelve a la ficha durante un guardado, se lee después de terminarlo.
      await ultimoCambio;
      if (token !== version || turno !== lectura) return;
      const respuesta = await obtenerResenas(id, pedida);
      if (token !== version || turno !== lectura) return;
      if (!Array.isArray(respuesta?.resenas) || !Number.isInteger(respuesta.totalPaginas)) {
        throw new Error("El servidor devolvió unas reseñas no válidas.");
      }
      pintarLista(respuesta);
      if (!cargada) {
        propia = respuesta.propia === null ? null : leerResena(respuesta.propia);
        aviso.textContent = `Se publicará con el nombre «${respuesta.autor}». La verán los usuarios con sesión iniciada.`;
        cargada = true;
        editando = propia !== null && borradores.has(id);
        pintarPropia();
      }
      actualizarControles();
    } catch (error) {
      if (token !== version || turno !== lectura) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(estado, error.message, true);
      reintentar.hidden = false;
      actualizarControles();
    }
  }

  // Devuelve si el cambio se ha confirmado y la ficha sigue abierta.
  async function cambiar(operacion, textoHecho) {
    const token = version, id = peliculaId, avisar = alPublicar(id);
    guardando = true;
    escribir(mensaje, "Guardando…");
    actualizarControles();
    const peticion = operacion(id);
    ultimoCambio = peticion.then(() => {}, () => {});
    try {
      const respuesta = await peticion;
      borradores.delete(id);
      if (respuesta.vista === true) avisar();
      if (token !== version) return false;
      propia = respuesta.propia === null ? null : leerResena(respuesta.propia);
      guardando = editando = false;
      pintarPropia();
      escribir(mensaje, textoHecho);
      mensaje.focus();
      return true;
    } catch (error) {
      if (token !== version) return false;
      guardando = false;
      if (error?.estado === 401) { alCaducar(); return false; }
      escribir(mensaje, error.message, true);
      actualizarControles();
      mensaje.focus();
      return false;
    }
  }

  // Moderación: el servidor vuelve a comprobar que la cuenta es administradora.
  async function retirarAjena({ autorId, autor }) {
    if (guardando || estaOcupado()) return;
    if (!window.confirm(`¿Retirar la reseña de ${autor}? No se puede deshacer.`)) return;
    const token = version;
    guardando = true;
    escribir(mensaje, "Retirando la reseña…");
    actualizarControles();
    let fallo = null;
    try {
      await retirarResena(peliculaId, autorId);
    } catch (error) {
      fallo = error;
    }
    if (token !== version) return;
    guardando = false;
    if (fallo?.estado === 401) { alCaducar(); return; }
    escribir(mensaje, fallo ? fallo.message : `Has retirado la reseña de ${autor}.`, fallo !== null);
    actualizarControles();
    mensaje.focus();
    if (!fallo || fallo.estado === 404) await cargar(pagina); // También si otro la retiró antes.
  }

  function anotarBorrador() {
    if (campo.value.trim() || editando) borradores.set(peliculaId, { texto: campo.value, spoilers: spoilers.checked });
    else borradores.delete(peliculaId);
    actualizarControles();
  }

  campo.addEventListener("input", anotarBorrador);
  spoilers.addEventListener("change", anotarBorrador);
  form.addEventListener("submit", evento => {
    evento.preventDefault();
    if (publicar.disabled) return;
    if (!longitud() || longitud() > MAXIMA) {
      escribir(mensaje, longitud() ? `La reseña admite ${MAXIMA} caracteres como máximo.` :
        "Escribe el texto de la reseña.", true);
      campo.focus();
      return;
    }
    const datos = { texto: campo.value, spoilers: spoilers.checked };
    void cambiar(id => guardarResena(id, datos), editando ? "Cambios guardados." : "Reseña publicada.");
  });
  editar.addEventListener("click", () => {
    editando = true;
    escribir(mensaje, "");
    pintarPropia();
    campo.focus();
  });
  cancelar.addEventListener("click", () => {
    editando = false;
    borradores.delete(peliculaId);
    escribir(mensaje, "");
    pintarPropia();
    editar.focus();
  });
  borrar.addEventListener("click", () => {
    if (!window.confirm("¿Borrar tu reseña de esta película? No se puede deshacer.")) return;
    void cambiar(borrarResena, "Has borrado tu reseña.");
  });
  reintentar.addEventListener("click", () => cargar(pagina));
  anterior.addEventListener("click", () => cargar(pagina - 1));
  siguiente.addEventListener("click", () => cargar(pagina + 1));

  function cerrar() {
    version++;
    peliculaId = propia = null;
    cargada = editando = guardando = false;
    pagina = totalPaginas = 1;
    zona.hidden = true;
    reintentar.hidden = paginas.hidden = true;
    lista.replaceChildren();
    botonesRetirar = [];
    escribir(estado, "");
    escribir(mensaje, "");
    pintarPropia();
  }

  return {
    actualizarControles,
    cerrar,
    abrir(id) {
      cerrar();
      peliculaId = id;
      zona.hidden = false;
      void cargar();
    },
    olvidarBorradores() { borradores.clear(); }
  };
}
