import { buscarPeliculas } from "./rest.js";
import { limitePaginas, textoAnio, textoTitulo, validarBusqueda } from "./catalogo.js";

const crear = (etiqueta, clase, texto) => {
  const elemento = document.createElement(etiqueta);
  elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
};

// Buscador que se abre desde un hueco libre, sin salir de «Para ti».
export function crearBuscadorHueco(buscar, { alElegir, alCerrar, alCaducar, estaElegida, crearCartel }) {
  const zona = buscar("buscador-hueco"), titulo = buscar("titulo-buscador-hueco");
  const form = buscar("form-hueco"), campo = buscar("titulo-hueco"), enviar = buscar("buscar-hueco");
  const cerrarBoton = buscar("cerrar-hueco"), mensaje = buscar("mensaje-hueco");
  const lista = buscar("resultados-hueco"), mas = buscar("mas-hueco");
  let indice = null, bloqueado = false, buscando = false;
  let peticion = 0; // Cada búsqueda, y cerrar el buscador, invalidan la anterior.
  let consulta = null;
  const botones = new Map();

  function escribir(texto, esError = false) {
    mensaje.textContent = texto;
    mensaje.classList.toggle("error", esError);
  }

  function actualizar(bloquear = bloqueado) {
    bloqueado = bloquear;
    campo.disabled = cerrarBoton.disabled = bloqueado;
    enviar.disabled = bloqueado || buscando;
    mas.disabled = bloqueado || buscando;
    for (const [boton, id] of botones) boton.disabled = bloqueado || estaElegida(id);
    form.setAttribute("aria-busy", String(buscando));
  }

  function limpiar() {
    peticion++;
    buscando = false;
    consulta = null;
    botones.clear();
    lista.replaceChildren();
    mas.hidden = true;
    campo.value = "";
    escribir("");
  }

  function crearResultado(pelicula) {
    const nombre = textoTitulo(pelicula?.titulo), anio = textoAnio(pelicula?.anio);
    const item = crear("li", ""), boton = crear("button", "resultado-hueco");
    const datos = crear("span", "resultado-hueco-datos");
    boton.type = "button";
    boton.setAttribute("aria-label", `Elegir ${nombre}. ${anio}`);
    datos.append(crear("strong", "", nombre), crear("span", "tarjeta-anio", anio));
    boton.append(crearCartel(pelicula?.cartel, nombre), datos);
    boton.addEventListener("click", () => { if (!boton.disabled) alElegir(pelicula, indice); });
    botones.set(boton, pelicula?.id);
    item.append(boton);
    return item;
  }

  async function pedir(pagina) {
    const token = ++peticion;
    buscando = true;
    escribir("Buscando películas…");
    actualizar();
    try {
      const respuesta = await buscarPeliculas({ ...consulta, pagina });
      if (token !== peticion) return;
      const peliculas = Array.isArray(respuesta?.peliculas) ? respuesta.peliculas : [];
      const antes = lista.querySelectorAll("li").length;
      lista.append(...peliculas.map(crearResultado));
      const total = antes + peliculas.length;
      mas.hidden = pagina >= limitePaginas(respuesta?.totalPaginas);
      consulta.pagina = pagina;
      escribir(total === 0 ? "No hay películas con ese título." : `${total} películas. Pulsa la que has visto.`);
      mensaje.focus();
    } catch (error) {
      if (token !== peticion) return;
      if (error?.estado === 401) { alCaducar(); return; }
      escribir(error.message, true);
      mensaje.focus();
    } finally {
      if (token === peticion) {
        buscando = false;
        actualizar();
      }
    }
  }

  form.addEventListener("submit", evento => {
    evento.preventDefault();
    if (enviar.disabled) return;
    const valida = validarBusqueda({ titulo: campo.value });
    if (!valida.valido) {
      escribir(valida.error, true);
      campo.focus();
      return;
    }
    botones.clear();
    lista.replaceChildren();
    mas.hidden = true;
    consulta = { titulo: valida.titulo, pagina: 0 };
    void pedir(1);
  });
  mas.addEventListener("click", () => { if (!mas.disabled && consulta) void pedir(consulta.pagina + 1); });

  function cerrar() {
    indice = null;
    zona.hidden = true;
    limpiar();
  }
  function cerrarAPeticion() {
    const anterior = indice;
    cerrar();
    alCerrar(anterior);
  }
  cerrarBoton.addEventListener("click", () => { if (!cerrarBoton.disabled) cerrarAPeticion(); });
  zona.addEventListener("keydown", evento => {
    if (evento.key !== "Escape" || bloqueado) return;
    evento.preventDefault();
    cerrarAPeticion();
  });

  return {
    actualizar,
    cerrar,
    get indice() { return indice; },
    abrir(nuevo) {
      limpiar();
      indice = nuevo;
      titulo.textContent = `Buscar la película ${nuevo + 1} de 3`;
      zona.hidden = false;
      actualizar();
      campo.focus();
    }
  };
}
