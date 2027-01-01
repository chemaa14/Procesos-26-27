import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { crearAplicacion } from "../Servidor/api.js";
import { DatosUsuarios } from "../Servidor/datos.js";
import { Sesiones } from "../Servidor/sesiones.js";
import { ErrorCatalogoTMDB } from "../Servidor/catalogo-tmdb.js";
import { PELICULAS_POR_FILA, crearServicioPortada } from "../Servidor/portada.js";
import { crearPanelPortada } from "../Cliente/panel-portada.js";

const peli = id => ({ id, title: `P${id}`, release_date: "2026-01-02", poster_path: null, vote_average: 7 });
const pagina = (...lista) => ({ page: 1, total_pages: 1, total_results: lista.length, results: lista });
const fallo = () => { throw new ErrorCatalogoTMDB("TMDB_TIMEOUT"); };

function servicio({ plataformas = [], discover = () => pagina(peli(1)), cartelera = () => pagina(peli(2)) } = {}) {
  const llamadas = [];
  const adaptador = { async consultar(ruta, parametros) {
    llamadas.push({ ruta, parametros });
    return ruta === "/discover/movie" ? discover() : cartelera();
  } };
  return { llamadas, portada: crearServicioPortada(adaptador, { obtener: async id => ({ plataformas: plataformas[id] ?? plataformas }) }) };
}
const resumen = ({ filas }) => filas.map(({ tipo, peliculas }) => [tipo, peliculas.map(p => p.id)]);

test("portada: con plataformas van primero las incluidas en ellas, sin repetir en cartelera", async () => {
  const { portada, llamadas } = servicio({ plataformas: [8, 337],
    discover: () => pagina(peli(1), { id: 0 }, peli(3)), cartelera: () => pagina(peli(3), peli(2)) });
  const respuesta = await portada.obtener("ana");
  assert.deepEqual(resumen(respuesta), [["plataformas", [1, 3]], ["cartelera", [2]]]);
  assert.deepEqual([respuesta.conPlataformas, respuesta.incompleta], [true, false]);
  const consulta = ruta => llamadas.find(llamada => llamada.ruta === ruta).parametros;
  assert.equal(consulta("/discover/movie").with_watch_providers, "8|337");
  assert.equal(consulta("/discover/movie").with_watch_monetization_types, "flatrate");
  assert.equal(consulta("/movie/now_playing").region, "ES");
  assert.deepEqual(respuesta.filas[0].peliculas[0], { id: 1, titulo: "P1", anio: 2026, cartel: null });
});

test("portada: sin plataformas solo enseña la cartelera y limita la fila", async () => {
  const { portada, llamadas } = servicio({ cartelera: () => pagina(...Array.from({ length: 20 }, (_, i) => peli(i + 1))) });
  const respuesta = await portada.obtener("ana");
  assert.equal(respuesta.conPlataformas, false);
  assert.deepEqual(llamadas.map(({ ruta }) => ruta), ["/movie/now_playing"]);
  assert.equal(respuesta.filas[0].peliculas.length, PELICULAS_POR_FILA);
});

test("portada: si falla una fila se enseña la otra; si fallan todas, es un error", async () => {
  const parcial = await servicio({ plataformas: [8], discover: fallo }).portada.obtener("ana");
  assert.deepEqual([resumen(parcial), parcial.incompleta], [[["cartelera", [2]]], true]);
  await assert.rejects(servicio({ plataformas: [8], discover: fallo, cartelera: fallo }).portada.obtener("ana"),
    { codigo: "TMDB_TIMEOUT" });
  assert.deepEqual((await servicio({ cartelera: () => pagina() }).portada.obtener("ana")).filas, []);
});

test("API portada: exige sesión, solo admite GET y traduce los fallos del catálogo", async () => {
  const datos = new DatosUsuarios(), sesiones = new Sesiones(), id = randomUUID();
  await datos.guardar({ id, nombre: "Ana", email: "ana@example.invalid", confirmado: true, eliminado: false, rol: "usuario" });
  const cookie = `cinematch_sesion=${await sesiones.crear(id)}`;
  let cartelera = () => pagina(peli(2));
  const { portada, llamadas } = servicio({ cartelera: () => cartelera() });
  const app = crearAplicacion({ datos, sesiones, portada, cookieSegura: false, registrarActividad() {} });
  app.servidor.listen(0, "127.0.0.1");
  await once(app.servidor, "listening");
  const base = `http://127.0.0.1:${app.servidor.address().port}/api/portada`;
  const pedir = async (ruta = "", opciones = { headers: { cookie } }) => {
    const respuesta = await fetch(base + ruta, opciones);
    return [respuesta.status, await respuesta.json()];
  };
  try {
    assert.equal((await pedir("", {}))[0], 401);
    assert.equal(llamadas.length, 0);
    assert.equal((await pedir("", { method: "POST", headers: { cookie } }))[0], 405);
    assert.equal((await pedir("?usuario=otro"))[0], 400);
    assert.deepEqual(resumen((await pedir())[1]), [["cartelera", [2]]]);
    cartelera = fallo;
    const [estado, cuerpo] = await pedir();
    assert.deepEqual([estado, cuerpo.codigo], [504, "CATALOGO_TIMEOUT"]);
  } finally {
    app.servidor.closeAllConnections();
    await new Promise(resolve => app.servidor.close(resolve));
  }
});

class Elemento {
  constructor() { Object.assign(this, { hijos: [], oyentes: {}, textContent: "", hidden: false, disabled: false }); this.classList = { toggle() {} }; }
  append(...hijos) { this.hijos.push(...hijos); }
  replaceChildren(...hijos) { this.hijos = hijos; }
  setAttribute() {}
  focus() {}
  addEventListener(tipo, fn) { this.oyentes[tipo] = fn; }
  querySelectorAll() { return []; }
}

test("panel portada: vacío, error con reintento y respuestas de otra cuenta", async () => {
  const originales = { document: globalThis.document, fetch: globalThis.fetch };
  const elementos = new Map(), pendientes = [];
  const el = id => elementos.get(id) ?? elementos.set(id, new Elemento()).get(id);
  const ceder = () => new Promise(resolve => setTimeout(resolve, 5));
  const responder = async (cuerpo, estado = 200) => {
    pendientes.shift()(new Response(JSON.stringify(cuerpo), { status: estado }));
    await ceder();
  };
  let caducadas = 0;
  globalThis.document = { createElement: () => new Elemento() };
  globalThis.fetch = () => new Promise(resolve => pendientes.push(resolve));
  const panel = crearPanelPortada(Object.assign(new Elemento(), { querySelector: id => el(id.slice(1)) }),
    { estaOcupado: () => false, alCaducar: () => caducadas++, crearTarjeta: p => Object.assign(new Elemento(), { id: p.id }) });
  const fila = id => ({ conPlataformas: false, incompleta: false, filas: [{ tipo: "cartelera", peliculas: [{ id }] }] });
  const visibles = () => el("filas-portada").hijos.flatMap(seccion => seccion.hijos[2].hijos.map(t => t.id));
  try {
    panel.cambiarUsuario({ id: "a" });
    assert.match(el("mensaje-portada").textContent, /Cargando/);
    panel.cambiarUsuario({ id: "b" });
    await responder(fila(1)); // Era de la cuenta anterior.
    assert.deepEqual(visibles(), []);
    await responder({ error: "El catálogo tardó demasiado en responder." }, 504);
    assert.match(el("mensaje-portada").textContent, /tardó/);
    assert.equal(el("reintentar-portada").hidden, false);
    el("reintentar-portada").oyentes.click();
    await responder(fila(5));
    assert.deepEqual(visibles(), [5]);
    assert.equal(el("aviso-plataformas").hidden, false);
    assert.equal(el("reintentar-portada").hidden, true);
    panel.recargar();
    await responder({ conPlataformas: true, incompleta: false, filas: [] });
    assert.match(el("mensaje-portada").textContent, /no hay películas/);
    panel.recargar();
    await responder({ error: "Sesión" }, 401);
    assert.equal(caducadas, 1);
  } finally { Object.assign(globalThis, originales); }
});
