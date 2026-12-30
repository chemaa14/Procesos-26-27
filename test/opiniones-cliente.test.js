import test from "node:test";
import assert from "node:assert/strict";
import { crearPanelValoracion } from "../Cliente/panel-valoracion.js";
import { crearPanelListas } from "../Cliente/panel-listas.js";

// DOM mínimo con árbol real, para poder buscar controles dentro de los paneles.
class Elemento {
  constructor(etiqueta = "div") {
    Object.assign(this, { etiqueta, hidden: false, disabled: false, value: "", checked: false, textContent: "",
      className: "", dataset: {}, atributos: {}, hijos: [], oyentes: {}, porId: new Map() });
    this.classList = { toggle() {}, add() {} };
  }
  addEventListener(tipo, fn) { (this.oyentes[tipo] ??= []).push(fn); }
  emitir(tipo) { for (const fn of this.oyentes[tipo] ?? []) fn({ preventDefault() {} }); }
  append(...hijos) { this.hijos.push(...hijos); }
  replaceChildren(...hijos) { this.hijos = hijos; }
  setAttribute(clave, valor) { this.atributos[clave] = valor; }
  focus() { Elemento.foco = this; }
  querySelector(selector) {
    if (!selector.startsWith("#")) return this.querySelectorAll(selector)[0] ?? null;
    if (!this.porId.has(selector)) this.porId.set(selector, new Elemento());
    return this.porId.get(selector);
  }
  querySelectorAll(selector) {
    const etiquetas = selector.split(", ");
    return this.hijos.flatMap(hijo => [...(etiquetas.includes(hijo.etiqueta) ? [hijo] : []), ...hijo.querySelectorAll(selector)]);
  }
}
globalThis.document = { createElement: etiqueta => new Elemento(etiqueta) };

let pendientes;
globalThis.fetch = (ruta, { method }) => new Promise(resolver => pendientes.push({ ruta, method,
  responder: (datos, estado = 200) => resolver(new Response(estado === 204 ? null : JSON.stringify(datos), { status: estado })) }));
const turno = async () => { for (let i = 0; i < 5; i++) await new Promise(setImmediate); };

function panelNotas() {
  pendientes = [];
  const zona = new Elemento(), control = { ocupado: false, caducadas: 0, vistas: [] };
  const panel = crearPanelValoracion(zona, { estaOcupado: () => control.ocupado, alCaducar: () => { control.caducadas++; },
    alPuntuar: id => () => control.vistas.push(id) });
  const notas = zona.querySelector("#botones-valoracion").hijos;
  return { panel, control, notas, zona, mensaje: zona.querySelector("#mensaje-valoracion"),
    quitar: zona.querySelector("#quitar-valoracion"), marcada: () => notas.findIndex(n => n.atributos["aria-pressed"] === "true") + 1 };
}

test("puntuación: carga, guarda, cambia y quita", async () => {
  const { panel, notas, quitar, marcada } = panelNotas();
  panel.abrir(1);
  await turno();
  assert.ok(notas[7].disabled);
  pendientes.at(-1).responder({ puntuacion: null });
  await turno();
  assert.ok(!notas[7].disabled && quitar.hidden);
  notas[7].emitir("click");
  notas[2].emitir("click"); // Mientras guarda se ignora.
  assert.equal(pendientes.length, 2);
  pendientes.at(-1).responder({ puntuacion: 8 });
  await turno();
  assert.equal(marcada(), 8);
  quitar.emitir("click");
  assert.equal(pendientes.at(-1).method, "DELETE");
  pendientes.at(-1).responder({ puntuacion: null });
  await turno();
  assert.equal(marcada(), 0);
});

test("puntuación: una respuesta atrasada no toca la ficha siguiente", async () => {
  const { panel, notas, marcada } = panelNotas();
  panel.abrir(1);
  await turno();
  const lectura = pendientes.at(-1);
  panel.abrir(2);
  await turno();
  pendientes.at(-1).responder({ puntuacion: 4 });
  lectura.responder({ puntuacion: 9 });
  await turno();
  assert.equal(marcada(), 4);
  // Un guardado pendiente retrasa la lectura al volver, para no enseñar el valor viejo.
  notas[9].emitir("click");
  const guardado = pendientes.at(-1);
  panel.abrir(2);
  await turno();
  assert.equal(pendientes.at(-1), guardado);
  guardado.responder({ puntuacion: 10 });
  await turno();
  assert.equal(marcada(), 0);
  pendientes.at(-1).responder({ puntuacion: 10 });
  await turno();
  assert.equal(marcada(), 10);
});

test("puntuación: si falla conserva la anterior y si caduca la sesión avisa", async () => {
  const { panel, control, notas, marcada, mensaje } = panelNotas();
  panel.abrir(1);
  await turno();
  pendientes.at(-1).responder({ puntuacion: 5 });
  await turno();
  notas[0].emitir("click");
  pendientes.at(-1).responder({ error: "Fallo" }, 500);
  await turno();
  assert.equal(marcada(), 5);
  assert.match(mensaje.textContent, /no ha cambiado/);
  notas[0].emitir("click");
  pendientes.at(-1).responder({ error: "Caducada" }, 401);
  await turno();
  assert.equal(control.caducadas, 1);
});

async function panelListas(iniciales) {
  pendientes = [];
  const zona = new Elemento(), ficha = new Elemento(), vista = new Elemento();
  const panel = crearPanelListas(zona, ficha, vista, { estaOcupado: () => false, alCaducar() {},
    crearTarjeta: pelicula => Object.assign(new Elemento("li"), { pelicula }) });
  panel.cambiarUsuario({ id: "a" });
  if (iniciales) { pendientes.at(-1).responder({ listas: iniciales }); await turno(); }
  return { panel, zona, ficha, vista, boton: vista.querySelector("#boton-vista-ficha"), filas: () => zona.querySelector("#mis-listas").hijos,
    casillas: () => ficha.querySelector("#opciones-listas").querySelectorAll("input") };
}

test("listas: crear una, marcar la película abierta y deshacer la marca si falla", async () => {
  const { panel, zona, filas, casillas } = await panelListas([]);
  panel.abrirPelicula(603);
  zona.querySelector("#nombre-lista").value = "Quiero ver";
  zona.querySelector("#form-lista").emitir("submit");
  pendientes.at(-1).responder({ id: "l1", nombre: "Quiero ver", peliculas: [] }, 201);
  await turno();
  assert.equal(filas().length, 1);
  const [casilla] = casillas();
  casilla.checked = true;
  casilla.emitir("change");
  assert.deepEqual([pendientes.at(-1).method, pendientes.at(-1).ruta], ["PUT", "/api/listas/l1/peliculas/603"]);
  assert.ok(casilla.disabled);
  pendientes.at(-1).responder({ id: "l1", nombre: "Quiero ver", peliculas: [603] });
  await turno();
  assert.ok(casillas()[0].checked);
  casillas()[0].checked = false;
  casillas()[0].emitir("change");
  pendientes.at(-1).responder({ error: "Fallo" }, 500);
  await turno();
  assert.ok(casillas()[0].checked && !casillas()[0].disabled);
});

test("listas: las respuestas de la cuenta anterior se descartan", async () => {
  const { panel, filas } = await panelListas();
  const vieja = pendientes.at(-1);
  panel.cambiarUsuario({ id: "b" });
  pendientes.at(-1).responder({ listas: [] });
  vieja.responder({ listas: [{ id: "x", nombre: "Ajena", peliculas: [] }] });
  await turno();
  assert.equal(filas().length, 0);
});

test("listas: abrir otra descarta la que aún cargaba", async () => {
  const { zona, filas } = await panelListas([{ id: "l1", nombre: "Una", peliculas: [1] }, { id: "l2", nombre: "Dos", peliculas: [2] }]);
  filas()[0].hijos[0].emitir("click");
  const primera = pendientes.at(-1);
  filas()[1].hijos[0].emitir("click");
  const datos = id => ({ total: 1, pagina: 1, totalPaginas: 1, peliculas: [{ id, titulo: `P${id}` }] });
  pendientes.at(-1).responder(datos(2));
  primera.responder(datos(1));
  await turno();
  assert.deepEqual(zona.querySelector("#peliculas-lista").hijos.map(item => item.pelicula.id), [2]);
});

const lista = (id, peliculas, extra) => ({ id, nombre: id, peliculas, ...extra });

test("vistas: el botón marca y desmarca, conserva el estado si falla y no aparece entre las casillas", async () => {
  const { panel, vista, boton, filas, casillas } = await panelListas([lista("vistas", [], { fija: true }), lista("l1", [])]);
  assert.ok(vista.hidden);
  panel.abrirPelicula(603);
  assert.ok(!vista.hidden && casillas().length === 1);
  assert.deepEqual(filas().map(fila => fila.hijos.length), [1, 3]); // La fija no se renombra ni se borra.
  const pulsada = () => boton.atributos["aria-pressed"] === "true";
  boton.emitir("click");
  boton.emitir("click"); // Mientras guarda se ignora.
  assert.equal(pendientes.length, 2);
  assert.deepEqual([pendientes[1].method, pendientes[1].ruta], ["PUT", "/api/listas/vistas/peliculas/603"]);
  pendientes[1].responder(lista("vistas", [603], { fija: true }));
  await turno();
  assert.ok(pulsada() && Elemento.foco === boton);
  panel.abrirPelicula(604);
  assert.ok(!pulsada());
  panel.abrirPelicula(603);
  boton.emitir("click");
  assert.equal(pendientes.at(-1).method, "DELETE");
  pendientes.at(-1).responder({ error: "Fallo" }, 500);
  await turno();
  assert.ok(pulsada());
});

test("vistas: puntuar avisa solo si el servidor la marca, también con otra ficha abierta", async () => {
  const { panel, control, notas } = panelNotas();
  const responder = async datos => { pendientes.at(-1).responder(datos); await turno(); };
  panel.abrir(1);
  await turno();
  await responder({ puntuacion: null });
  notas[4].emitir("click");
  await responder({ puntuacion: 5, vista: false });
  assert.deepEqual(control.vistas, []);
  notas[5].emitir("click");
  const guardado = pendientes.at(-1);
  panel.abrir(2);
  guardado.responder({ puntuacion: 6, vista: true });
  await turno();
  assert.deepEqual(control.vistas, [1]);
  const listas = await panelListas([lista("vistas", [9], { fija: true })]);
  listas.panel.abrirPelicula(1);
  listas.panel.marcarVistas([1, 9]);
  assert.equal(listas.boton.atributos["aria-pressed"], "true");
});
