import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { crearAplicacion } from "../Servidor/api.js";
import { DatosUsuarios } from "../Servidor/datos.js";
import { Sesiones } from "../Servidor/sesiones.js";
import { Valoraciones } from "../Servidor/valoraciones.js";
import { Listas } from "../Servidor/listas.js";
import { crearServicioDetalle } from "../Servidor/detalle-pelicula.js";
import { ErrorCatalogoTMDB } from "../Servidor/catalogo-tmdb.js";
import { crearRegistroActividad } from "../Servidor/actividad.js";
import { definirContratoOpiniones } from "../integracion/contrato-opiniones.js";
import { definirContratoResenas } from "../integracion/contrato-resenas.js";
import { Resenas } from "../Servidor/resenas.js";
import { REGLAS } from "../Servidor/limites.js";

definirContratoOpiniones(async () => {
  const datos = new DatosUsuarios(), ids = [randomUUID(), randomUUID()], eliminados = new Set();
  for (const id of ids) await datos.guardar({ id, nombre: "P", email: `${id}@example.invalid`, confirmado: true, eliminado: false });
  const usuarios = { buscarPorId: async id => eliminados.has(id) ? { id, eliminado: true } : datos.buscarPorId(id) };
  return { ids, valoraciones: new Valoraciones(usuarios), listas: new Listas(usuarios),
    async eliminar(id) { eliminados.add(id); }, async cerrar() {} };
});

definirContratoResenas(async () => {
  const datos = new DatosUsuarios(), eliminados = new Set();
  const crear = async nombre => {
    const id = randomUUID();
    await datos.guardar({ id, nombre: nombre ?? `${id}@example.invalid`, email: `${id}@example.invalid`, confirmado: true, eliminado: false });
    return id;
  };
  const ids = [await crear("Ana"), await crear("Luis"), await crear()];
  const usuarios = { buscarPorId: async id => eliminados.has(id) ? { id, eliminado: true } : datos.buscarPorId(id) };
  return { ids, resenas: new Resenas(usuarios),
    crearCuentas: n => Promise.all(Array.from({ length: n }, (_, i) => crear(`Cuenta ${i}`))),
    async eliminar(id) { eliminados.add(id); }, async cerrar() {} };
});

async function conAPI(comprobar, opciones = {}) {
  const datos = new DatosUsuarios(), sesiones = new Sesiones(), registros = [];
  const control = { llamadas: 0 };
  const detalle = crearServicioDetalle({ async consultar(ruta) {
    control.llamadas++;
    const id = Number(ruta.split("/").at(-1));
    if (id === 404) throw new ErrorCatalogoTMDB("TMDB_NO_ENCONTRADO");
    return { id, title: `Película ${id}`, release_date: "1999-01-01", genres: [] };
  } });
  const { servidor } = crearAplicacion({ datos, sesiones, detalle, cookieSegura: false,
    registrarActividad: crearRegistroActividad({ escribir: linea => registros.push(linea) }), ...opciones });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  const base = `http://127.0.0.1:${servidor.address().port}`;
  try {
    await comprobar({ control, registros,
      async cuenta(confirmado = true, rol = "usuario") {
        const id = randomUUID();
        await datos.guardar({ id, nombre: "P", email: `${id}@example.invalid`, confirmado, eliminado: false, rol });
        return `cinematch_sesion=${await sesiones.crear(id)}`;
      },
      async pedir(ruta, cookie, metodo = "GET", cuerpo, headers = {}) {
        const r = await fetch(base + ruta, { method: metodo, headers: { ...(cookie && { Cookie: cookie }), "X-CineMatch": "1",
          ...(cuerpo !== undefined && { "Content-Type": "application/json" }), ...headers },
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
        return { estado: r.status, allow: r.headers.get("allow"), cuerpo: r.status === 204 ? null : await r.json() };
      } });
  } finally {
    servidor.closeAllConnections();
    await new Promise(resolve => servidor.close(resolve));
  }
}

const R = "/api/peliculas/603/resena", RS = "/api/peliculas/603/resenas";
const V = "/api/peliculas/603/valoracion", L = "/api/listas";
const RUTAS = id => [[V, "GET"], [V, "PUT", { puntuacion: 8 }], [V, "DELETE"], [L, "GET"], [L, "POST", { nombre: "Otra" }],
  [`${L}/${id}`, "GET"], [`${L}/${id}`, "PUT", { nombre: "Mía" }], [`${L}/${id}/peliculas/603`, "PUT"],
  [`${L}/${id}/peliculas/603`, "DELETE"], [`${L}/${id}`, "DELETE"],
  [`${L}/vistas`, "GET"], [`${L}/vistas/peliculas/604`, "PUT"], [`${L}/vistas/peliculas/603`, "DELETE"],
  [RS, "GET"], [R, "PUT", { texto: "Mía", spoilers: false }], [R, "DELETE"], [`${RS}/${id}`, "DELETE"]];

test("API opiniones: todas las rutas exigen sesión confirmada, cabecera y método", async () => {
  await conAPI(async ({ cuenta, pedir, control }) => {
    const pendiente = await cuenta(false), cookie = await cuenta();
    for (const [ruta, metodo, cuerpo] of RUTAS(randomUUID())) {
      assert.equal((await pedir(ruta, null, metodo, cuerpo)).estado, 401, `${metodo} ${ruta}`);
      assert.equal((await pedir(ruta, pendiente, metodo, cuerpo)).estado, 401);
      if (metodo !== "GET") assert.equal((await pedir(ruta, cookie, metodo, cuerpo, { "X-CineMatch": "" })).estado, 403);
    }
    assert.equal((await pedir(V, cookie, "POST", {})).allow, "GET, PUT, DELETE");
    assert.equal((await pedir(L, cookie, "DELETE")).allow, "GET, POST");
    assert.equal((await pedir(R, cookie)).allow, "PUT, DELETE");
    assert.equal((await pedir(RS, cookie, "PUT", {})).allow, "GET");
    assert.equal((await pedir(`${L}/${randomUUID()}/peliculas/1`, cookie)).allow, "PUT, DELETE");
    assert.equal(control.llamadas, 0);
  });
});

test("API opiniones: una cuenta no ve ni cambia los datos de otra", async () => {
  await conAPI(async ({ cuenta, pedir }) => {
    const ana = await cuenta(), luis = await cuenta();
    await pedir(V, ana, "PUT", { puntuacion: 9 });
    await pedir(R, ana, "PUT", { texto: "Opinión original", spoilers: true });
    const { cuerpo: { id } } = await pedir(L, ana, "POST", { nombre: "De Ana" });
    await pedir(`${L}/${id}/peliculas/603`, ana, "PUT");
    for (const [ruta, metodo, cuerpo] of RUTAS(id)) {
      const { estado, cuerpo: respuesta } = await pedir(ruta, luis, metodo, cuerpo);
      if (ruta.startsWith(RS) && ruta.includes(id)) assert.equal(estado, 403);
      else if (ruta.includes(id)) assert.equal(estado, 404, `${metodo} ${ruta}`);
      assert.ok(!JSON.stringify(respuesta).includes("De Ana"));
    }
    assert.deepEqual((await pedir(V, ana)).cuerpo, { puntuacion: 9 });
    assert.equal((await pedir(RS, ana)).cuerpo.propia.texto, "Opinión original");
    assert.deepEqual((await pedir(L, ana)).cuerpo, { listas: [
      { id: "vistas", nombre: "Películas vistas", fija: true, peliculas: [603] }, { id, nombre: "De Ana", peliculas: [603] }] });
  });
});

test("API valoraciones: rechaza valores, cuerpos e identificadores no válidos", async () => {
  await conAPI(async ({ cuenta, pedir }) => {
    const cookie = await cuenta();
    for (const cuerpo of [{ puntuacion: 0 }, { puntuacion: 11 }, { puntuacion: 5.5 }, { puntuacion: "8" }, {},
      { puntuacion: 8, usuarioId: "otro" }]) {
      const r = await pedir(V, cookie, "PUT", cuerpo);
      assert.equal(r.estado, 400);
      assert.equal(r.cuerpo.codigo, "VALORACION_INVALIDA");
    }
    for (const id of ["0", "abc", "2147483648", "1.5"]) {
      assert.equal((await pedir(`/api/peliculas/${id}/valoracion`, cookie, "PUT", { puntuacion: 5 })).estado, 400);
    }
    assert.equal((await pedir("/api/peliculas/404/valoracion", cookie, "PUT", { puntuacion: 5 })).estado, 404);
    assert.equal((await pedir(`${V}?x=1`, cookie)).estado, 400);
    assert.deepEqual((await pedir(V, cookie)).cuerpo, { puntuacion: null });
    assert.deepEqual((await pedir(V, cookie, "PUT", { puntuacion: 8 })).cuerpo, { puntuacion: 8, vista: true });
    assert.deepEqual((await pedir(V, cookie, "DELETE")).cuerpo, { puntuacion: null });
  });
});

test("API listas: ciclo completo con páginas, errores claros y registro sin nombres", async () => {
  await conAPI(async ({ cuenta, pedir, registros }) => {
    const cookie = await cuenta();
    const creada = await pedir(L, cookie, "POST", { nombre: "Nombre privado" });
    assert.equal(creada.estado, 201);
    const ruta = `${L}/${creada.cuerpo.id}`;
    assert.equal((await pedir(L, cookie, "POST", { nombre: "nombre PRIVADO" })).estado, 409);
    assert.equal((await pedir(L, cookie, "POST", { nombre: "" })).estado, 400);
    assert.equal((await pedir(L, cookie, "POST", { nombre: "A", usuarioId: "otro" })).estado, 400);
    for (let id = 1; id <= 13; id++) assert.equal((await pedir(`${ruta}/peliculas/${id}`, cookie, "PUT")).estado, 200);
    assert.equal((await pedir(`${ruta}/peliculas/404`, cookie, "PUT")).estado, 404);
    const primera = (await pedir(ruta, cookie)).cuerpo;
    assert.deepEqual([primera.total, primera.pagina, primera.totalPaginas, primera.peliculas.length], [13, 1, 2, 12]);
    assert.deepEqual(primera.peliculas[0], { id: 13, titulo: "Película 13", anio: 1999, cartel: null });
    assert.deepEqual((await pedir(`${ruta}?pagina=2`, cookie)).cuerpo.peliculas.map(p => p.id), [1]);
    // La página 2 desaparece al quitar una: se devuelve la última que existe.
    await pedir(`${ruta}/peliculas/1`, cookie, "DELETE");
    assert.equal((await pedir(`${ruta}?pagina=2`, cookie)).cuerpo.pagina, 1);
    for (const consulta of ["?pagina=0", "?pagina=x", "?pagina=1&pagina=2", "?otra=1"]) {
      assert.equal((await pedir(ruta + consulta, cookie)).estado, 400, consulta);
    }
    assert.equal((await pedir(ruta, cookie, "PUT", { nombre: "Nuevo" })).cuerpo.nombre, "Nuevo");
    assert.equal((await pedir(ruta, cookie, "DELETE")).estado, 204);
    assert.equal((await pedir(ruta, cookie)).estado, 404);
    const texto = registros.join("\n");
    assert.ok(!texto.includes("privado") && !texto.includes(creada.cuerpo.id));
    assert.ok(texto.includes('"/api/listas/:id/peliculas/:id"'));
  });
});

test("API vistas: puntuar y elegir las tres últimas las marca; quitar la nota no las desmarca", async () => {
  await conAPI(async ({ cuenta, pedir }) => {
    const cookie = await cuenta();
    const vistas = async () => (await pedir(`${L}/vistas`, cookie)).cuerpo.peliculas.map(p => p.id);
    assert.deepEqual(await vistas(), []);
    await pedir(V, cookie, "PUT", { puntuacion: 0 });
    await pedir("/api/peliculas/404/valoracion", cookie, "PUT", { puntuacion: 5 });
    assert.deepEqual(await vistas(), []);
    await pedir(V, cookie, "PUT", { puntuacion: 7 });
    await pedir(V, cookie, "DELETE");
    assert.deepEqual(await vistas(), [603]);
    assert.equal((await pedir("/api/recientes", cookie, "PUT", { peliculas: [1, 2, 3] })).estado, 200);
    assert.deepEqual(await vistas(), [1, 2, 3, 603]);
    // Quitar la marca conserva la puntuación.
    await pedir(V, cookie, "PUT", { puntuacion: 9 });
    assert.equal((await pedir(`${L}/vistas/peliculas/603`, cookie, "DELETE")).estado, 200);
    assert.deepEqual((await pedir(V, cookie)).cuerpo, { puntuacion: 9 });
    for (const r of [await pedir(`${L}/vistas`, cookie, "DELETE"), await pedir(`${L}/vistas`, cookie, "PUT", { nombre: "X" })]) {
      assert.deepEqual([r.estado, r.cuerpo.codigo], [409, "LISTA_FIJA"]);
    }
  });
});

test("API reseñas: valida el cuerpo, marca como vista y no registra el texto", async () => {
  await conAPI(async ({ cuenta, pedir, registros }) => {
    const cookie = await cuenta(), lector = await cuenta();
    for (const cuerpo of [{}, { texto: "x" }, { texto: "x", spoilers: "no" }, { texto: "", spoilers: false },
      { texto: "x".repeat(2001), spoilers: false }, { texto: "x", spoilers: false, usuarioId: "otro" }]) {
      const r = await pedir(R, cookie, "PUT", cuerpo);
      assert.deepEqual([r.estado, r.cuerpo.codigo], [400, "RESENA_INVALIDA"]);
    }
    const nueva = { texto: "<script>alert(1)</script> texto privado", spoilers: true };
    assert.equal((await pedir("/api/peliculas/404/resena", cookie, "PUT", nueva)).estado, 404);
    assert.deepEqual((await pedir(`${L}/vistas`, cookie)).cuerpo.peliculas, []);
    const r = await pedir(R, cookie, "PUT", nueva);
    assert.deepEqual([r.estado, r.cuerpo.vista, r.cuerpo.propia.texto], [200, true, nueva.texto]);
    assert.equal((await pedir(`${L}/vistas`, cookie)).cuerpo.total, 1);
    const { cuerpo } = await pedir(`${RS}?pagina=1`, lector);
    assert.deepEqual([cuerpo.propia, cuerpo.total, cuerpo.resenas[0].spoilers], [null, 1, true]);
    for (const consulta of ["?pagina=0", "?pagina=x", "?pagina=1&pagina=2", "?otra=1"]) {
      assert.equal((await pedir(RS + consulta, lector)).estado, 400, consulta);
    }
    assert.deepEqual((await pedir(R, cookie, "DELETE")).cuerpo, { propia: null });
    assert.equal((await pedir(RS, lector)).cuerpo.total, 0);
    const texto = registros.join("\n");
    assert.ok(!texto.includes("texto privado") && texto.includes('"/api/peliculas/:id/resena"'));
  });
});

test("API reseñas: solo un administrador retira la de otra cuenta y queda registrado sin el texto", async () => {
  await conAPI(async ({ cuenta, pedir, registros }) => {
    const autor = await cuenta(), otra = await cuenta(), admin = await cuenta(true, "administrador");
    await pedir(R, autor, "PUT", { texto: "Texto ofensivo", spoilers: false });
    assert.ok(!("autorId" in (await pedir(RS, otra)).cuerpo.resenas[0]));
    const { autorId } = (await pedir(RS, admin)).cuerpo.resenas[0];
    for (const cookie of [otra, autor]) assert.equal((await pedir(`${RS}/${autorId}`, cookie, "DELETE")).estado, 403);
    assert.equal((await pedir(`${RS}/${autorId}`, admin, "DELETE", undefined, { "X-CineMatch": "" })).estado, 403);
    assert.equal((await pedir(`${RS}/${autorId}`, admin)).allow, "DELETE");
    assert.equal((await pedir(RS, otra)).cuerpo.total, 1);
    assert.equal((await pedir(`${RS}/${autorId}`, admin, "DELETE")).estado, 204);
    assert.equal((await pedir(RS, autor)).cuerpo.propia, null);
    const repetida = await pedir(`${RS}/${autorId}`, admin, "DELETE");
    assert.deepEqual([repetida.estado, repetida.cuerpo.codigo], [404, "RESENA_NO_ENCONTRADA"]);
    const retiradas = registros.map(linea => JSON.parse(linea)).filter(r => r.evento === "resena_retirada");
    assert.deepEqual(retiradas.map(r => [r.objetivoId, r.ruta]), [[autorId, "/api/peliculas/:id/resenas/:id"]]);
    assert.ok(retiradas[0].usuarioId && retiradas[0].usuarioId !== autorId && !registros.join().includes("ofensivo"));
  });
});

test("API reseñas: limita las publicaciones por cuenta, no la lectura ni a otras cuentas", async () => {
  await conAPI(async ({ cuenta, pedir }) => {
    const cookie = await cuenta(), otra = await cuenta(), cuerpo = { texto: "x", spoilers: false };
    for (let i = 0; i < REGLAS.resenaUsuario.maximo; i++) assert.equal((await pedir(R, cookie, "PUT", cuerpo)).estado, 200);
    assert.equal((await pedir(R, cookie, "PUT", cuerpo)).estado, 429);
    assert.equal((await pedir(RS, cookie)).estado, 200);
    assert.equal((await pedir(R, cookie, "DELETE")).estado, 200);
    assert.equal((await pedir(R, otra, "PUT", cuerpo)).estado, 200);
  });
});

test("API listas: conserva el hueco de una película retirada de TMDB y responde 503 sin catálogo", async () => {
  const listas = { obtener: async () => ({ id: "x", nombre: "L", peliculas: [404, 7] }) };
  await conAPI(async ({ cuenta, pedir }) => {
    const { cuerpo } = await pedir(`${L}/${randomUUID()}`, await cuenta());
    assert.deepEqual(cuerpo.peliculas.map(p => p.titulo), [null, "Película 7"]);
  }, { listas });
  await conAPI(async ({ cuenta, pedir }) => {
    assert.equal((await pedir(L, await cuenta())).estado, 503);
  }, { detalle: null });
});
