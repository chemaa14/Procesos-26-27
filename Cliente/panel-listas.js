import {
  anadirALista, borrarLista, crearLista, obtenerLista, obtenerListas, quitarDeLista, renombrarLista
} from "./rest.js";

// Lista fija que el servidor da a todas las cuentas.
const VISTAS = "vistas";

const crear = (etiqueta, clase, texto) => {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
};

const crearBoton = (texto, etiqueta, alPulsar) => {
  const boton = crear("button", "boton boton-secundario", texto);
  boton.type = "button";
  boton.setAttribute("aria-label", etiqueta);
  boton.addEventListener("click", alPulsar);
  return boton;
};

export const textoTotal = total => total === 1 ? "1 película" : `${total} películas`;

export function leerLista(dato) {
  if (typeof dato?.id !== "string" || typeof dato.nombre !== "string" ||
      !Array.isArray(dato.peliculas) || !dato.peliculas.every(Number.isInteger)) {
    throw new Error("El servidor devolvió una lista no válida.");
  }
  return { id: dato.id, nombre: dato.nombre, fija: dato.fija === true, peliculas: [...dato.peliculas] };
}

// «Mis listas» y, en la ficha, el botón «La he visto» y las casillas de las listas propias.
export function crearPanelListas(panel, zonaFicha, zonaVista, { estaOcupado, alCaducar, crearTarjeta }) {
  const buscar = id => panel.querySelector(`#${id}`);
  const form = buscar("form-lista"), nombre = buscar("nombre-lista"), botonCrear = buscar("crear-lista");
  const mensaje = buscar("mensaje-listas"), reintentar = buscar("reintentar-listas"), indice = buscar("mis-listas");
  const abiertaZona = buscar("lista-abierta"), abiertaTitulo = buscar("titulo-lista-abierta");
  const abiertaMensaje = buscar("mensaje-lista-abierta"), abiertaPeliculas = buscar("peliculas-lista");
  const paginas = buscar("paginacion-lista"), paginaTexto = buscar("pagina-lista");
  const anterior = buscar("lista-anterior"), siguiente = buscar("lista-siguiente"), cerrarBoton = buscar("cerrar-lista");
  const fichaOpciones = zonaFicha.querySelector("#opciones-listas");
  const fichaMensaje = zonaFicha.querySelector("#mensaje-listas-ficha");

  const botonVista = zonaVista.querySelector("#boton-vista-ficha");
  const vistaMensaje = zonaVista.querySelector("#mensaje-vista");
  const listaVistas = () => listas?.find(lista => lista.id === VISTAS);
  const propias = () => (listas ?? []).filter(lista => !lista.fija);

  let usuarioId = null, listas = null, guardando = false, peliculaId = null;
  let version = 0; // Cambia con la cuenta.
  let abierta = null, lectura = 0; // Cada apertura o página invalida la anterior.
  let editando = null;

  function escribir(elemento, texto, esError = false) {
    elemento.textContent = texto;
    elemento.classList.toggle("error", esError);
  }

  function actualizarControles() {
    const bloqueado = !usuarioId || estaOcupado() || guardando || listas === null;
    for (const zona of [form, indice, abiertaPeliculas, fichaOpciones]) {
      for (const control of zona.querySelectorAll("button, input")) control.disabled = bloqueado;
    }
    nombre.disabled = botonCrear.disabled = botonVista.disabled = bloqueado;
    reintentar.disabled = estaOcupado();
    cerrarBoton.disabled = estaOcupado();
    anterior.disabled = bloqueado || !abierta || abierta.pagina <= 1;
    siguiente.disabled = bloqueado || !abierta || abierta.pagina >= abierta.totalPaginas;
  }

  // Un cambio cada vez. Devuelve false si falla o si ya se ha cambiado de cuenta.
  async function guardar(operacion, zonaMensaje) {
    if (guardando || estaOcupado() || listas === null) return false;
    const token = version;
    guardando = true;
    escribir(zonaMensaje, "Guardando…");
    actualizarControles();
    try {
      const resultado = await operacion();
      if (token !== version) return false;
      const lista = resultado === null ? null : leerLista(resultado);
      guardando = false;
      escribir(zonaMensaje, "");
      return { lista };
    } catch (error) {
      if (token !== version) return false;
      guardando = false;
      if (error?.estado === 401) { alCaducar(); return false; }
      escribir(zonaMensaje, error.message, true);
      // La lista ya no existe: se borró desde otra ventana.
      if (error?.codigo === "LISTA_NO_ENCONTRADA") void cargar();
      else pintar();
      return false;
    }
  }

  function sustituir(lista) {
    listas = listas.map(otra => otra.id === lista.id ? lista : otra);
    pintar();
  }

  function pintar() {
    pintarIndice();
    pintarFicha();
    actualizarControles();
  }

  function pintarIndice() {
    indice.replaceChildren(...(listas ?? []).map(lista => {
      const item = crear("li", "lista-fila");
      if (editando === lista.id) {
        item.append(crearEdicion(lista));
        return item;
      }
      const abrirBoton = crear("button", "lista-nombre");
      abrirBoton.type = "button";
      abrirBoton.append(crear("strong", "", lista.nombre), crear("span", "tarjeta-anio", textoTotal(lista.peliculas.length)));
      abrirBoton.addEventListener("click", () => abrirLista(lista.id, 1));
      item.append(abrirBoton);
      if (lista.fija) return item;
      item.append(
        crearBoton("Cambiar nombre", `Cambiar el nombre de ${lista.nombre}`, () => {
          editando = lista.id;
          pintar();
          indice.querySelector("input")?.focus();
        }),
        crearBoton("Borrar", `Borrar la lista ${lista.nombre}`, () => eliminar(lista)));
      return item;
    }));
  }

  function crearEdicion(lista) {
    const edicion = crear("form", "lista-edicion");
    const campo = crear("input");
    campo.type = "text";
    campo.value = lista.nombre;
    campo.maxLength = 60;
    campo.setAttribute("aria-label", `Nuevo nombre de ${lista.nombre}`);
    const aceptar = crear("button", "boton boton-primario", "Guardar");
    aceptar.type = "submit";
    const terminar = () => { editando = null; pintar(); mensaje.focus(); };
    edicion.append(campo, aceptar, crearBoton("Cancelar", "Cancelar el cambio de nombre", terminar));
    edicion.addEventListener("submit", async evento => {
      evento.preventDefault();
      const nuevo = campo.value;
      const hecho = await guardar(() => renombrarLista(lista.id, nuevo), mensaje);
      if (!hecho) {
        const otro = indice.querySelector("input");
        if (otro) { otro.value = nuevo; otro.focus(); }
        return;
      }
      editando = null;
      escribir(mensaje, `Ahora se llama «${hecho.lista.nombre}».`);
      sustituir(hecho.lista);
      if (abierta?.id === lista.id) abiertaTitulo.textContent = hecho.lista.nombre;
      mensaje.focus();
    });
    return edicion;
  }

  async function eliminar(lista) {
    if (!window.confirm(`¿Borrar la lista «${lista.nombre}»? Tiene ${textoTotal(lista.peliculas.length)}. No se puede deshacer.`)) return;
    if (!await guardar(() => borrarLista(lista.id), mensaje)) return;
    listas = listas.filter(otra => otra.id !== lista.id);
    if (abierta?.id === lista.id) cerrarLista();
    escribir(mensaje, `Has borrado «${lista.nombre}».`);
    pintar();
    mensaje.focus();
  }

  function pintarFicha() {
    zonaFicha.hidden = peliculaId === null || listas === null;
    zonaVista.hidden = peliculaId === null || !listaVistas();
    botonVista.setAttribute("aria-pressed", String(Boolean(listaVistas()?.peliculas.includes(peliculaId))));
    if (zonaFicha.hidden) return fichaOpciones.replaceChildren();
    if (!propias().length) {
      const aviso = crear("p", "ayuda", "Aún no has creado ninguna lista. ");
      const enlace = crear("a", "", "Crea la primera en Mis listas");
      enlace.href = "#/listas";
      aviso.append(enlace, ".");
      return fichaOpciones.replaceChildren(aviso);
    }
    fichaOpciones.replaceChildren(...propias().map(lista => {
      const etiqueta = crear("label", "opcion-lista");
      const casilla = crear("input");
      casilla.type = "checkbox";
      casilla.checked = lista.peliculas.includes(peliculaId);
      casilla.dataset.lista = lista.id;
      casilla.addEventListener("change", () => marcar(lista.id, casilla.checked));
      etiqueta.append(casilla, crear("span", "", lista.nombre));
      return etiqueta;
    }));
  }

  async function marcar(id, incluir) {
    const pelicula = peliculaId, zonaMensaje = id === VISTAS ? vistaMensaje : fichaMensaje;
    const hecho = await guardar(() => (incluir ? anadirALista : quitarDeLista)(id, pelicula), zonaMensaje);
    if (!hecho) return;
    if (pelicula === peliculaId) {
      escribir(zonaMensaje, incluir ? `Añadida a «${hecho.lista.nombre}».` : `Quitada de «${hecho.lista.nombre}».`);
    }
    sustituir(hecho.lista);
    if (pelicula === peliculaId) {
      const casilla = [...fichaOpciones.querySelectorAll("input")].find(otra => otra.dataset.lista === id);
      (id === VISTAS ? botonVista : casilla)?.focus();
    }
    if (abierta?.id === id) void abrirLista(id, abierta.pagina, false);
  }

  function cerrarLista() {
    lectura++;
    abierta = null;
    abiertaZona.hidden = true;
    abiertaPeliculas.replaceChildren();
    escribir(abiertaMensaje, "");
  }

  async function abrirLista(id, pagina, enfocar = true) {
    if (estaOcupado()) return;
    const token = ++lectura;
    const conocida = listas?.find(lista => lista.id === id);
    abierta = { id, pagina, totalPaginas: pagina };
    abiertaZona.hidden = false;
    abiertaTitulo.textContent = conocida?.nombre ?? "";
    abiertaPeliculas.replaceChildren();
    paginas.hidden = true;
    escribir(abiertaMensaje, "Cargando películas…");
    if (enfocar) abiertaTitulo.focus();
    try {
      const datos = await obtenerLista(id, pagina);
      if (token !== lectura) return;
      if (!Array.isArray(datos?.peliculas) || !Number.isInteger(datos.totalPaginas)) {
        throw new Error("El servidor devolvió una lista no válida.");
      }
      abierta = { id, pagina: datos.pagina, totalPaginas: datos.totalPaginas };
      escribir(abiertaMensaje, datos.total ? textoTotal(datos.total) :
        id === VISTAS ? "Aún no has marcado ninguna. Abre la ficha de una película y pulsa «La he visto»." :
          "Esta lista está vacía. Abre la ficha de una película y márcala en «Guardar en mis listas».");
      abiertaPeliculas.replaceChildren(...datos.peliculas.map(pelicula => crearElemento(id, pelicula)));
      paginaTexto.textContent = `Página ${datos.pagina} de ${datos.totalPaginas}`;
      paginas.hidden = datos.totalPaginas <= 1;
    } catch (error) {
      if (token !== lectura) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(abiertaMensaje, error.message, true);
      if (error?.codigo === "LISTA_NO_ENCONTRADA") void cargar();
    }
    actualizarControles();
  }

  function crearElemento(id, pelicula) {
    const titulo = pelicula.titulo ?? "Película retirada del catálogo";
    const item = pelicula.titulo ? crearTarjeta(pelicula) : crear("li", "", titulo);
    const quitar = crearBoton("Quitar de la lista", `Quitar ${titulo} de la lista`, async () => {
      const hecho = await guardar(() => quitarDeLista(id, pelicula.id), abiertaMensaje);
      if (!hecho) return;
      sustituir(hecho.lista);
      if (abierta?.id === id) void abrirLista(id, abierta.pagina);
    });
    quitar.classList.add("boton-vista");
    item.append(quitar);
    return item;
  }

  async function cargar() {
    if (!usuarioId) return;
    const token = version;
    reintentar.hidden = true;
    escribir(mensaje, "Recuperando tus listas…");
    try {
      const respuesta = await obtenerListas();
      if (token !== version) return;
      if (!Array.isArray(respuesta?.listas)) throw new Error("El servidor devolvió unas listas no válidas.");
      listas = respuesta.listas.map(leerLista);
      if (abierta && !listas.some(lista => lista.id === abierta.id)) cerrarLista();
      escribir(mensaje, propias().length ? "" : "Puedes crear tu primera lista, por ejemplo «Quiero ver».");
    } catch (error) {
      if (token !== version) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(mensaje, error.message, true);
      reintentar.hidden = false;
    }
    pintar();
  }

  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (botonCrear.disabled) return;
    if (!nombre.value.trim()) {
      escribir(mensaje, "Escribe un nombre para la lista.", true);
      nombre.focus();
      return;
    }
    const hecho = await guardar(() => crearLista(nombre.value), mensaje);
    if (hecho) {
      nombre.value = "";
      listas.push(hecho.lista);
      escribir(mensaje, `Has creado «${hecho.lista.nombre}».`);
      pintar();
    }
    nombre.focus();
  });
  reintentar.addEventListener("click", cargar);
  botonVista.addEventListener("click", () => {
    if (!botonVista.disabled && listaVistas()) void marcar(VISTAS, !listaVistas().peliculas.includes(peliculaId));
  });
  cerrarBoton.addEventListener("click", () => { cerrarLista(); mensaje.focus(); });
  anterior.addEventListener("click", () => { if (abierta) void abrirLista(abierta.id, abierta.pagina - 1); });
  siguiente.addEventListener("click", () => { if (abierta) void abrirLista(abierta.id, abierta.pagina + 1); });

  return {
    actualizarControles,
    // El servidor ya las ha marcado al puntuar o al guardar las tres últimas.
    marcarVistas(ids) {
      const vistas = listaVistas();
      const nuevas = ids.filter(id => vistas && !vistas.peliculas.includes(id));
      if (!nuevas.length) return;
      sustituir({ ...vistas, peliculas: [...nuevas.reverse(), ...vistas.peliculas] });
      if (abierta?.id === VISTAS) void abrirLista(VISTAS, abierta.pagina, false);
    },
    abrirPelicula(id) {
      peliculaId = id;
      escribir(fichaMensaje, "");
      escribir(vistaMensaje, "");
      pintarFicha();
      actualizarControles();
    },
    cerrarPelicula() {
      peliculaId = null;
      escribir(fichaMensaje, "");
      escribir(vistaMensaje, "");
      pintarFicha();
    },
    cambiarUsuario(usuario) {
      const nuevoId = usuario?.id ?? null;
      if (nuevoId === usuarioId && nuevoId !== null) return;
      usuarioId = nuevoId;
      version++;
      listas = editando = peliculaId = null;
      guardando = false;
      nombre.value = "";
      reintentar.hidden = true;
      escribir(mensaje, "");
      cerrarLista();
      panel.hidden = !usuarioId;
      pintar();
      void cargar();
    }
  };
}
