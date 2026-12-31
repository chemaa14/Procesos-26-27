import test from "node:test";
import assert from "node:assert/strict";
import { crearEstadoRecientes, textoEntendido } from "../Cliente/recientes-estado.js";
import { crearPanelRecomendaciones } from "../Cliente/panel-recomendaciones.js";

const peli = id => ({ id, titulo: `P${id}`, anio: 2000, cartel: null });
const respuesta = (...ids) => ({ peliculas: ids.map(peli) });
const ids = estado => estado.huecos.map(p => p?.id ?? null);

test("recientes cliente: sustituir una conserva las otras y su posición", () => {
  const estado = crearEstadoRecientes();
  assert.equal(estado.anadir(peli(1)), "sin-cargar");
  estado.recibir(estado.version, respuesta(1, 2, 3));
  assert.equal(estado.cambios, false);
  assert.equal(estado.anadir(peli(4)), "completa");
  estado.quitar(1);
  assert.equal(estado.completa, false);
  assert.equal(estado.anadir(peli(3)), "repetida");
  assert.equal(estado.anadir(peli(4)), "anadida");
  assert.deepEqual(ids(estado), [1, 4, 3]);
  estado.deshacer();
  assert.deepEqual(ids(estado), [1, 2, 3]);
});

test("recientes cliente: solo una confirmación coherente y vigente cambia lo guardado", () => {
  const estado = crearEstadoRecientes();
  estado.recibir(estado.version, respuesta());
  [1, 2, 3].forEach(id => estado.anadir(peli(id)));
  const solicitud = estado.prepararGuardado();
  assert.throws(() => estado.confirmar(solicitud, respuesta(3, 2, 1)));
  assert.equal(estado.cambios, true);
  assert.equal(estado.confirmar(solicitud, respuesta(1, 2, 3)), true);
  assert.equal(estado.cambios, false);
  estado.reiniciar();
  assert.equal(estado.confirmar(solicitud, respuesta(1, 2, 3)), false);
  assert.deepEqual(ids(estado), [null, null, null]);
});

test("recomendaciones cliente: resume lo entendido", () => {
  assert.equal(textoEntendido({ generos: ["comedia"], excluidos: ["terror", "drama"], duracionMaxima: 90,
    directores: ["Icíar Bollaín"], paises: ["España"], idiomas: ["español"], periodo: { desde: 1990, hasta: 1999 } }),
  "Hemos entendido: comedia; sin terror ni drama; películas de Icíar Bollaín; de España; en español; 90 minutos como máximo; de 1990 a 1999.");
  assert.equal(textoEntendido({}), "");
});

// DOM mínimo: basta para comprobar el comportamiento del panel.
class Elemento {
  constructor(etiqueta) {
    Object.assign(this, { etiqueta, hijos: [], oyentes: {}, textContent: "", value: "", disabled: false, hidden: false });
    this.classList = { toggle() {} };
  }
  append(...hijos) { this.hijos.push(...hijos); }
  replaceChildren(...hijos) { this.hijos = hijos; }
  get children() { return this.hijos; }
  querySelector(etiqueta) { return this.querySelectorAll(etiqueta)[0] ?? null; }
  setAttribute() {}
  focus() {}
  addEventListener(tipo, oyente) { this.oyentes[tipo] = oyente; }
  emitir(tipo) { return this.oyentes[tipo]?.({ preventDefault() {} }); }
  querySelectorAll(etiqueta) {
    return this.hijos.flatMap(hijo => [...(hijo.etiqueta === etiqueta ? [hijo] : []), ...hijo.querySelectorAll(etiqueta)]);
  }
}

async function conPanel(comprobar) {
  const originales = { document: globalThis.document, fetch: globalThis.fetch };
  const elementos = new Map();
  const pendientes = [];
  const control = { caducadas: 0 };
  globalThis.document = { createElement: etiqueta => new Elemento(etiqueta) };
  globalThis.fetch = (ruta, { method, body }) => new Promise(resolve => pendientes.push({ ruta, method, body,
    responder: (cuerpo, estado = 200) => resolve(new Response(JSON.stringify(cuerpo), { status: estado })) }));
  const raiz = { querySelector(id) {
    if (!elementos.has(id)) elementos.set(id, new Elemento("div"));
    return elementos.get(id);
  } };
  const panel = crearPanelRecomendaciones(raiz, { estaOcupado: () => false, alCaducar: () => control.caducadas++,
    crearCartel: () => new Elemento("span"), crearTarjeta: p => Object.assign(new Elemento("li"), { pelicula: p }) });
  const ceder = () => new Promise(resolve => setTimeout(resolve, 5));
  try {
    panel.cambiarUsuario({ id: "a" });
    pendientes.shift().responder(respuesta(1, 2, 3));
    await ceder();
    await comprobar({ panel, control, pendientes, ceder, el: id => raiz.querySelector(`#${id}`),
      pedir(texto) {
        raiz.querySelector("#descripcion-recomendacion").value = texto;
        void raiz.querySelector("#form-recomendaciones").emitir("submit");
        return pendientes.pop();
      } });
  } finally { Object.assign(globalThis, originales); }
}
const recomendadas = (...lista) => ({ entendido: {}, mensaje: null, motivo: null,
  peliculas: lista.map(id => ({ ...peli(id), motivos: ["m"], plataformas: [{ id: 8, nombre: "Ocho" }] })) });
const mostradas = el => el("lista-recomendaciones").hijos.map(li => li.pelicula.id);

test("panel: una respuesta tardía no aparece tras cambiar plataformas ni en otra cuenta", async () => {
  await conPanel(async ({ panel, pendientes, ceder, el, pedir }) => {
    const antigua = pedir("comedia");
    panel.descartarRecomendaciones("Vuelve a pedir.");
    const nueva = pedir("drama");
    nueva.responder(recomendadas(20));
    await ceder();
    antigua.responder(recomendadas(10));
    await ceder();
    assert.deepEqual(mostradas(el), [20]);
    assert.equal(el("pedir-recomendaciones").disabled, false);

    const deA = pedir("terror");
    panel.cambiarUsuario({ id: "b" });
    pendientes.pop().responder(respuesta());
    deA.responder(recomendadas(30));
    await ceder();
    assert.deepEqual(mostradas(el), []);
    assert.equal(panel.contiene(1), false);
  });
});

test("panel: al repetir envía lo ya mostrado y otra cuenta empieza de cero", async () => {
  await conPanel(async ({ panel, pendientes, ceder, pedir }) => {
    const primera = pedir("drama");
    assert.deepEqual(JSON.parse(primera.body), { descripcion: "drama", mostradas: [] });
    primera.responder(recomendadas(20, 21, 22));
    await ceder();
    const segunda = pedir("drama");
    assert.deepEqual(JSON.parse(segunda.body).mostradas, [20, 21, 22]);
    segunda.responder(recomendadas(23, 20));
    await ceder();
    panel.cambiarUsuario({ id: "b" });
    pendientes.pop().responder(respuesta(1, 2, 3));
    await ceder();
    assert.deepEqual(JSON.parse(pedir("drama").body).mostradas, []);
  });
});

test("panel: un error al guardar mantiene el borrador y permite reintentar", async () => {
  await conPanel(async ({ panel, pendientes, ceder, el }) => {
    el("lista-recientes").querySelectorAll("button")[0].emitir("click");
    panel.anadir(peli(9));
    void el("guardar-recientes").emitir("click");
    pendientes.pop().responder({ error: "TMDB tarda." }, 504);
    await ceder();
    assert.match(el("mensaje-recientes").textContent, /TMDB tarda.*pendiente/);
    assert.equal(panel.contiene(9), true);
    assert.equal(el("guardar-recientes").disabled, false);
    void el("guardar-recientes").emitir("click");
    pendientes.pop().responder(respuesta(9, 2, 3));
    await ceder();
    assert.equal(el("guardar-recientes").disabled, true);
  });
});

test("panel: una sesión caducada vuelve al acceso", async () => {
  await conPanel(async ({ control, ceder, pedir }) => {
    pedir("comedia").responder({ error: "Sesión" }, 401);
    await ceder();
    assert.equal(control.caducadas, 1);
  });
});

async function buscarEnHueco({ el, pendientes, ceder }, titulo, ...lista) {
  el("titulo-hueco").value = titulo;
  el("form-hueco").emitir("submit");
  const peticion = pendientes.pop();
  peticion.responder({ peliculas: lista.map(peli), pagina: 1, totalPaginas: 1, totalResultados: lista.length });
  await ceder();
  return peticion;
}
const boton = (el, lista, indice) => el(lista).hijos[indice].querySelector("button");

test("hueco: busca y elige las tres sin pasar por el catálogo, cada una en su posición", async () => {
  await conPanel(async contexto => {
    const { panel, pendientes, ceder, el } = contexto;
    panel.cambiarUsuario({ id: "b" });
    pendientes.pop().responder(respuesta());
    await ceder();
    boton(el, "lista-recientes", 1).emitir("click");
    assert.equal(el("buscador-hueco").hidden, false);
    const peticion = await buscarEnHueco(contexto, " Dune ", 5, 6);
    assert.equal(peticion.ruta, "/api/peliculas?titulo=Dune&pagina=1");
    boton(el, "resultados-hueco", 0).emitir("click"); // Ocupa el 2 y pasa al 1.
    await buscarEnHueco(contexto, "Dune", 5, 6);
    assert.equal(boton(el, "resultados-hueco", 0).disabled, true); // La 5 ya está elegida.
    boton(el, "resultados-hueco", 1).emitir("click");
    await buscarEnHueco(contexto, "Otra", 7);
    boton(el, "resultados-hueco", 0).emitir("click");
    assert.equal(el("buscador-hueco").hidden, true);
    void el("guardar-recientes").emitir("click");
    assert.deepEqual(JSON.parse(pendientes.pop().body), { peliculas: [6, 5, 7] });
  });
});

test("hueco: cerrar o cambiar de cuenta descarta los resultados pendientes", async () => {
  await conPanel(async ({ panel, pendientes, ceder, el }) => {
    const abrirYBuscar = () => {
      el("lista-recientes").querySelectorAll("button")[0].emitir("click");
      el("titulo-hueco").value = "Dune";
      el("form-hueco").emitir("submit");
      return pendientes.pop();
    };
    el("lista-recientes").querySelectorAll("button")[0].emitir("click"); // Quitar la primera.
    const cerrada = abrirYBuscar();
    el("cerrar-hueco").emitir("click");
    const ajena = abrirYBuscar();
    panel.cambiarUsuario({ id: "b" });
    for (const p of [cerrada, ajena]) p.responder({ peliculas: [peli(5)], pagina: 1, totalPaginas: 1 });
    await ceder();
    assert.equal(el("buscador-hueco").hidden, true);
    assert.equal(el("resultados-hueco").hijos.length, 0);
  });
});

test("hueco: un título vacío no consulta y una sesión caducada vuelve al acceso", async () => {
  await conPanel(async ({ control, pendientes, ceder, el }) => {
    const primero = () => el("lista-recientes").querySelectorAll("button")[0];
    primero().emitir("click");
    primero().emitir("click");
    el("titulo-hueco").value = "  ";
    el("form-hueco").emitir("submit");
    assert.equal(pendientes.length, 0);
    assert.match(el("mensaje-hueco").textContent, /Escribe un título/);
    el("titulo-hueco").value = "Dune";
    el("form-hueco").emitir("submit");
    pendientes.pop().responder({ error: "Sesión" }, 401);
    await ceder();
    assert.equal(control.caducadas, 1);
  });
});
