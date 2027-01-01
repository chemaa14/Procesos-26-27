import test from "node:test";
import assert from "node:assert/strict";
import { crearVentana } from "../integracion/ventana-falsa.js";

// Ejecuta el gui.js real sobre un DOM mínimo y con respuestas que se resuelven a mano.
class Elemento {
  constructor(id = "") {
    Object.assign(this, { id, hidden: false, disabled: false, value: "", textContent: "", className: "",
      dataset: {}, style: {}, atributos: {}, hijos: [], oyentes: {}, isConnected: true });
    this.classList = { toggle() {}, add() {}, remove() {}, contains: () => false };
  }
  addEventListener(tipo, fn) { (this.oyentes[tipo] ??= []).push(fn); }
  emitir(tipo, datos = {}) {
    for (const fn of this.oyentes[tipo] ?? []) fn({ preventDefault() {}, target: this, currentTarget: this, ...datos });
  }
  append(...hijos) { this.hijos.push(...hijos); }
  replaceChildren(...hijos) { this.hijos = hijos; }
  setAttribute(clave, valor) { this.atributos[clave] = valor; }
  getAttribute(clave) { return this.atributos[clave] ?? null; }
  removeAttribute(clave) { delete this.atributos[clave]; }
  querySelector(selector) { return elemento(selector.replace("#", "")); }
  querySelectorAll() { return []; }
  focus() {}
  reset() {}
  setCustomValidity() {}
}

const elementos = new Map();
const elemento = id => elementos.get(id) ?? elementos.set(id, new Elemento(id)).get(id);
globalThis.document = {
  getElementById: elemento, createElement: () => new Elemento(), createTextNode: () => new Elemento(),
  querySelectorAll: () => [], querySelector: () => null, addEventListener() {}
};
globalThis.window = crearVentana();
globalThis.FormData = class { *[Symbol.iterator]() {} };

const json = (datos, estado = 200) => new Response(JSON.stringify(datos),
  { status: estado, headers: { "Content-Type": "application/json" } });
const pendientes = [];
globalThis.fetch = ruta => {
  if (ruta === "/api/sesion") return Promise.resolve(json({ usuario: { id: "u1", nombre: "Ana", email: "a@b.es", rol: "usuario" },
    id: "u1", nombre: "Ana", email: "a@b.es", rol: "usuario" }));
  if (ruta === "/api/login") return Promise.resolve(json({ usuario: { id: "u1", nombre: "Ana", email: "a@b.es", rol: "usuario" },
    id: "u1", nombre: "Ana", email: "a@b.es", rol: "usuario" }));
  if (!/^\/api\/(sugerencia|peliculas)/.test(ruta)) return Promise.resolve(json({}));
  return new Promise(resolver => pendientes.push({ ruta, responder: datos => resolver(json(datos)) }));
};

await import("../Cliente/gui.js");
const turno = async () => { for (let i = 0; i < 5; i += 1) await new Promise(setImmediate); };
await turno();

const ultima = parte => pendientes.findLast(({ ruta }) => ruta.startsWith(parte));
const buscar = titulo => {
  elemento("busqueda-titulo").value = titulo;
  elemento("form-busqueda").emitir("submit");
  return ultima("/api/peliculas?");
};
const sugerir = () => { elemento("form-sugerencia").emitir("submit"); return ultima("/api/sugerencia"); };
const pagina = (titulo, numero = 1) => ({ pagina: numero, totalPaginas: 3, totalResultados: 60,
  peliculas: [{ id: 603, titulo, anio: 1999, cartel: null }] });
const sugerida = { pelicula: { id: 77, titulo: "Antigua" }, totalCandidatas: 9 };
const fichasPedidas = () => pendientes.filter(({ ruta }) => /^\/api\/peliculas\/77/.test(ruta)).length;

function seVenLosResultados(fichasAntes) {
  assert.equal(fichasPedidas(), fichasAntes, "no debe abrirse la ficha de la sugerencia antigua");
  assert.equal(elemento("detalle-pelicula").hidden, true);
  assert.equal(elemento("resultados").hidden, false);
  assert.equal(elemento("boton-sugerencia").disabled, false);
  assert.equal(elemento("estado-sugerencia").textContent, "");
}

test("carrera: sin otra acción, la sugerencia abre su ficha", async () => {
  sugerir().responder(sugerida);
  await turno();
  assert.equal(fichasPedidas(), 1);
  assert.equal(elemento("detalle-pelicula").hidden, false);
  assert.match(elemento("estado-sugerencia").textContent, /Antigua/);
});

test("carrera: una búsqueda ya terminada manda sobre la sugerencia retrasada", async () => {
  const antes = fichasPedidas(), sugerencia = sugerir();
  buscar("Matrix").responder(pagina("Matrix"));
  await turno();
  sugerencia.responder(sugerida);
  await turno();
  seVenLosResultados(antes);
});

test("carrera: una búsqueda sin terminar también manda sobre la sugerencia", async () => {
  const antes = fichasPedidas(), sugerencia = sugerir(), busqueda = buscar("Matrix");
  sugerencia.responder(sugerida);
  await turno();
  assert.equal(fichasPedidas(), antes);
  busqueda.responder(pagina("Matrix"));
  await turno();
  seVenLosResultados(antes);
});

test("carrera: cambiar de página descarta la sugerencia pendiente", async () => {
  const antes = fichasPedidas(), sugerencia = sugerir();
  elemento("pagina-siguiente").emitir("click");
  ultima("/api/peliculas?").responder(pagina("Matrix 2", 2));
  await turno();
  sugerencia.responder(sugerida);
  await turno();
  seVenLosResultados(antes);
});

test("carrera: volver a los resultados descarta la sugerencia pendiente", async () => {
  const antes = fichasPedidas(), sugerencia = sugerir();
  elemento("volver-resultados").emitir("click");
  sugerencia.responder(sugerida);
  await turno();
  seVenLosResultados(antes);
});

test("carrera: pedir una sugerencia descarta la búsqueda pendiente", async () => {
  const antes = fichasPedidas(), busqueda = buscar("Lenta"), sugerencia = sugerir();
  assert.equal(elemento("estado-catalogo").textContent, "");
  sugerencia.responder(sugerida);
  await turno();
  busqueda.responder(pagina("Lenta"));
  await turno();
  assert.equal(fichasPedidas(), antes + 1);
  assert.equal(elemento("detalle-pelicula").hidden, false);
  assert.ok(window.location.href.endsWith("#/pelicula/77"));
});

test("carrera: tras cerrar sesión no se abre la sugerencia pendiente", async () => {
  const antes = fichasPedidas(), sugerencia = sugerir();
  elemento("cerrar-sesion").emitir("click");
  await turno();
  sugerencia.responder(sugerida);
  await turno();
  assert.equal(fichasPedidas(), antes);
  assert.equal(elemento("panel-catalogo").hidden, true);
});

test("ficha: tiene dirección propia y Atrás vuelve a los resultados sin que reaparezca", async () => {
  elemento("cerrar-sesion").emitir("click");
  await turno();
  assert.equal(window.location.href, "http://localhost/");
  elemento("form-login").emitir("submit");
  await turno();
  buscar("Matrix").responder(pagina("Matrix"));
  await turno();
  const tarjeta = elemento("lista-peliculas").hijos[0].hijos[0];
  tarjeta.emitir("click");
  assert.ok(window.location.href.endsWith("#/pelicula/603"));
  const ficha = ultima("/api/peliculas/603");
  window.history.back();
  assert.ok(window.location.href.endsWith("#/buscar"));
  assert.equal(elemento("resultados").hidden, false);
  ficha.responder({ id: 603, titulo: "Matrix" }); // Llega tarde.
  await turno();
  assert.equal(elemento("detalle-contenido").hidden, true);
});

test("carrera: cambiar de apartado descarta la sugerencia pendiente", async () => {
  const antes = fichasPedidas(), sugerencia = sugerir();
  window.irAEnlace("#/listas");
  sugerencia.responder(sugerida);
  await turno();
  assert.equal(fichasPedidas(), antes);
  assert.ok(window.location.href.endsWith("#/listas"));
});

test("portada: se oculta al buscar y vuelve al quitar la búsqueda, aunque la respuesta llegue tarde", async () => {
  window.irAEnlace("#/buscar");
  elemento("quitar-busqueda").emitir("click");
  assert.equal(elemento("portada").hidden, false);
  const busqueda = buscar("Matrix");
  assert.equal(elemento("portada").hidden, true);
  elemento("quitar-busqueda").emitir("click");
  busqueda.responder(pagina("Matrix"));
  await turno();
  assert.equal(elemento("portada").hidden, false);
  assert.equal(elemento("resultados").hidden, true);
  assert.equal(elemento("quitar-busqueda").hidden, true);
});
