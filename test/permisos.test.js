// Matriz de permisos: recorre todas las rutas de la API con cada tipo de cuenta.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { crearAplicacion } from "../Servidor/api.js";
import { DatosUsuarios } from "../Servidor/datos.js";
import { Sesiones } from "../Servidor/sesiones.js";
import { crearServicioDetalle } from "../Servidor/detalle-pelicula.js";

const METODOS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const LISTA = randomUUID(), CUENTA = randomUUID();

// [método, ruta, cuerpo válido]. «admin» exige ese rol; «propia» admite también a la propia cuenta.
const matriz = ({ lista = LISTA, cuenta = CUENTA } = {}) => [
  ["GET", "/api/perfil"],
  ["DELETE", "/api/perfil"],
  ["GET", "/api/sesion"],
  ["GET", "/api/usuarios", undefined, "admin"],
  ["POST", "/api/usuarios", { nombre: "Nueva", email: "nueva@example.invalid" }, "admin"],
  ["GET", `/api/usuarios/${cuenta}/activo`, undefined, "admin"],
  ["DELETE", `/api/usuarios/${cuenta}`, undefined, "propia"],
  ["GET", "/api/plataformas"],
  ["GET", "/api/preferencias/plataformas"],
  ["PUT", "/api/preferencias/plataformas", { plataformas: [337] }],
  ["GET", "/api/portada"],
  ["GET", "/api/sugerencia"],
  ["GET", "/api/generos"],
  ["GET", "/api/peliculas?titulo=Matrix"],
  ["GET", "/api/peliculas/603"],
  ["GET", "/api/peliculas/603/disponibilidad"],
  ["GET", "/api/recientes"],
  ["PUT", "/api/recientes", { peliculas: [11, 12, 13] }],
  ["POST", "/api/recomendaciones", { descripcion: "drama" }],
  ["GET", "/api/peliculas/603/valoracion"],
  ["PUT", "/api/peliculas/603/valoracion", { puntuacion: 2 }],
  ["DELETE", "/api/peliculas/603/valoracion"],
  ["GET", "/api/peliculas/603/resenas"],
  ["PUT", "/api/peliculas/603/resena", { texto: "De Luis", spoilers: false }],
  ["DELETE", "/api/peliculas/603/resena"],
  ["DELETE", `/api/peliculas/603/resenas/${cuenta}`, undefined, "admin"],
  ["GET", "/api/listas"],
  ["POST", "/api/listas", { nombre: "Otra" }],
  ["GET", `/api/listas/${lista}`],
  ["PUT", `/api/listas/${lista}`, { nombre: "Cambiada" }],
  ["DELETE", `/api/listas/${lista}`],
  ["PUT", `/api/listas/${lista}/peliculas/604`],
  ["DELETE", `/api/listas/${lista}/peliculas/603`]
];
// Sin sesión a propósito: acceso, registro, confirmación, recuperación y estado.
const PUBLICAS = ["/api/health", "/api/registro", "/api/login", "/api/logout", "/api/confirmacion",
  "/api/confirmacion/reenviar", "/api/password/solicitar", "/api/password/restablecer",
  "/api/auth/google", "/api/auth/google/callback", "/api/prueba/email"];
const sinConsulta = ruta => ruta.split("?")[0];

async function conAPI(comprobar) {
  const datos = new DatosUsuarios(), sesiones = new Sesiones();
  const identidades = []; // Cuenta con la que se llama a cada servicio del catálogo.
  const conCuenta = async usuarioId => { identidades.push(usuarioId); return {}; };
  const { servidor } = crearAplicacion({ datos, sesiones, cookieSegura: false, registrarActividad() {},
    limites: { async exigir() {}, async olvidar() {} },
    detalle: crearServicioDetalle({ consultar: async ruta =>
      ({ id: Number(ruta.split("/").at(-1)), title: "P", release_date: "1999-01-01", genres: [] }) }),
    catalogo: { buscar: async () => ({}) },
    disponibilidad: { obtener: (_, usuarioId) => conCuenta(usuarioId) },
    plataformas: { listar: async () => ({ region: "ES", plataformas: [{ id: 8 }, { id: 337 }] }) },
    recomendaciones: { recomendar: conCuenta }, portada: { obtener: conCuenta },
    sugerencias: { sugerir: conCuenta, listarGeneros: async () => ({}) } });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  const base = `http://127.0.0.1:${servidor.address().port}`;
  try {
    await comprobar({ datos, identidades,
      async cuenta(campos = {}) {
        const id = randomUUID();
        const usuario = { id, nombre: "Ana", email: `${id}@example.invalid`, confirmado: true, eliminado: false, ...campos };
        await datos.guardar(usuario);
        return { id, usuario, cookie: `cinematch_sesion=${await sesiones.crear(id)}` };
      },
      async pedir(metodo, ruta, { cookie, cuerpo, cabecera = true } = {}) {
        const r = await fetch(base + ruta, { method: metodo, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
          headers: { ...(cookie && { cookie }), ...(cabecera && { "X-CineMatch": "1" }),
            ...(cuerpo !== undefined && { "Content-Type": "application/json" }) } });
        const texto = await r.text();
        return { estado: r.status, texto, cuerpo: texto ? JSON.parse(texto) : null };
      } });
  } finally {
    servidor.closeAllConnections();
    await new Promise(resolve => servidor.close(resolve));
  }
}

test("permisos: la matriz incluye todas las rutas que atiende el servidor", () => {
  const codigo = readFileSync(new URL("../Servidor/api.js", import.meta.url), "utf8");
  const conocidas = [...PUBLICAS, ...matriz().map(([, ruta]) => sinConsulta(ruta))];
  const fijas = new Set([...codigo.matchAll(/(?:ruta|pathname) === "(\/api\/[^"]+)"/g)].map(([, ruta]) => ruta));
  const patrones = [...codigo.matchAll(/\/(\^\\\/api\\\/.+\$)\//g)].map(([, patron]) => new RegExp(patron));
  assert.ok(fijas.size >= 20 && patrones.length >= 7, `${fijas.size} rutas y ${patrones.length} patrones`);
  for (const ruta of fijas) assert.ok(conocidas.includes(ruta), `Falta ${ruta} en la matriz`);
  for (const patron of patrones) assert.ok(conocidas.some(ruta => patron.test(ruta)), `Falta ${patron} en la matriz`);
});

test("permisos: sin una sesión válida no se entra en ninguna ruta, con ningún método", async () => {
  await conAPI(async ({ cuenta, pedir, datos, identidades }) => {
    const eliminada = await cuenta();
    await datos.guardar({ ...eliminada.usuario, eliminado: true });
    const cookies = { ninguna: undefined, inventada: `cinematch_sesion=${"a".repeat(43)}`,
      pendiente: (await cuenta({ confirmado: false, rol: "administrador" })).cookie, eliminada: eliminada.cookie };
    for (const [caso, cookie] of Object.entries(cookies)) {
      for (const [metodo, ruta, cuerpo] of matriz()) {
        assert.equal((await pedir(metodo, ruta, { cookie, cuerpo })).estado, 401, `${caso}: ${metodo} ${ruta}`);
      }
    }
    for (const ruta of new Set(matriz().map(([, ruta]) => ruta))) {
      for (const metodo of METODOS) {
        const { estado } = await pedir(metodo, ruta, { cuerpo: metodo === "GET" ? undefined : {} });
        assert.ok([401, 405].includes(estado), `${metodo} ${ruta}: ${estado}`);
      }
    }
    assert.deepEqual(identidades, []);
  });
});

test("permisos: todo cambio exige la cabecera propia, también al administrador", async () => {
  await conAPI(async ({ cuenta, pedir }) => {
    const { cookie } = await cuenta({ rol: "administrador" });
    for (const [metodo, ruta, cuerpo] of matriz().filter(([metodo]) => metodo !== "GET")) {
      assert.equal((await pedir(metodo, ruta, { cookie, cuerpo, cabecera: false })).estado, 403, `${metodo} ${ruta}`);
    }
    assert.equal((await pedir("GET", "/api/perfil", { cookie })).estado, 200);
  });
});

test("permisos: otra cuenta, sea normal o administradora, no ve ni cambia datos ajenos", async () => {
  await conAPI(async ({ cuenta, pedir, identidades }) => {
    const ana = await cuenta(), deAna = { cookie: ana.cookie };
    const { id: lista } = (await pedir("POST", "/api/listas", { ...deAna, cuerpo: { nombre: "Secreta" } })).cuerpo;
    await pedir("PUT", `/api/listas/${lista}/peliculas/603`, deAna);
    await pedir("PUT", "/api/peliculas/603/valoracion", { ...deAna, cuerpo: { puntuacion: 9 } });
    await pedir("PUT", "/api/peliculas/603/resena", { ...deAna, cuerpo: { texto: "De Ana", spoilers: false } });
    await pedir("PUT", "/api/recientes", { ...deAna, cuerpo: { peliculas: [1, 2, 3] } });
    await pedir("PUT", "/api/preferencias/plataformas", { ...deAna, cuerpo: { plataformas: [8] } });
    const PRIVADAS = ["/api/perfil", "/api/listas", `/api/listas/${lista}`, "/api/peliculas/603/valoracion",
      "/api/recientes", "/api/preferencias/plataformas"];
    const estadoDeAna = async () => [
      ...await Promise.all(PRIVADAS.map(async ruta => (await pedir("GET", ruta, deAna)).texto)),
      (await pedir("GET", "/api/peliculas/603/resenas", deAna)).cuerpo.propia];
    const antes = await estadoDeAna();
    assert.ok(antes[1].includes("Secreta") && antes[3].includes("9") && antes.at(-1).texto === "De Ana");

    for (const rol of ["usuario", "administrador"]) {
      const otra = await cuenta({ nombre: "Luis", rol });
      identidades.length = 0;
      for (const [metodo, ruta, cuerpo, permiso] of matriz({ lista, cuenta: ana.id })) {
        // Las acciones de administración se comprueban aparte; aquí, solo que la cuenta normal no llega.
        if (ruta === "/api/perfil" && metodo === "DELETE" || permiso && rol === "administrador") continue;
        const { estado, texto } = await pedir(metodo, ruta, { cookie: otra.cookie, cuerpo });
        const esperado = permiso ? 403 : ruta.includes(lista) ? 404 : metodo === "POST" && ruta === "/api/listas" ? 201 : 200;
        assert.equal(estado, esperado, `${rol}: ${metodo} ${ruta}`);
        assert.ok(!texto.includes("Secreta") && !texto.includes(ana.usuario.email), `${rol}: ${metodo} ${ruta}`);
        if (rol === "usuario") assert.ok(!texto.includes(ana.id), `${metodo} ${ruta}`);
      }
      assert.equal(identidades.length, 4);
      assert.ok(identidades.every(id => id === otra.id), "El catálogo usa la cuenta de la sesión");
      assert.equal((await pedir("DELETE", "/api/perfil", { cookie: otra.cookie })).estado, 204);
      assert.deepEqual(await estadoDeAna(), antes, rol);
    }
  });
});

test("permisos: el administrador puede administrar y pierde el acceso en cuanto cambia su rol", async () => {
  await conAPI(async ({ cuenta, pedir, datos }) => {
    const ana = await cuenta(), admin = await cuenta({ rol: "administrador" }), { cookie } = admin;
    await pedir("PUT", "/api/peliculas/603/resena", { cookie: ana.cookie, cuerpo: { texto: "De Ana", spoilers: false } });
    const deAdmin = matriz({ cuenta: ana.id }).filter(([, , , permiso]) => permiso)
      .sort(([, a], [, b]) => (a === `/api/usuarios/${ana.id}`) - (b === `/api/usuarios/${ana.id}`)); // Borrar la cuenta, al final.
    await datos.guardar({ ...admin.usuario, rol: "usuario" });
    for (const [metodo, ruta, cuerpo] of deAdmin) {
      assert.equal((await pedir(metodo, ruta, { cookie, cuerpo })).estado, 403, `${metodo} ${ruta}`);
    }
    await datos.guardar(admin.usuario);
    for (const [metodo, ruta, cuerpo] of deAdmin) {
      const esperado = { GET: 200, POST: 201, DELETE: 204 }[metodo];
      assert.equal((await pedir(metodo, ruta, { cookie, cuerpo })).estado, esperado, `${metodo} ${ruta}`);
    }
    assert.equal((await pedir("GET", "/api/perfil", { cookie: ana.cookie })).estado, 401);
  });
});

test("permisos: los cuerpos, identificadores y consultas no válidos se rechazan sin error interno", async () => {
  await conAPI(async ({ cuenta, pedir }) => {
    const { cookie } = await cuenta({ rol: "administrador" }), victima = await cuenta();
    for (const [metodo, ruta, valido] of matriz().filter(([, , cuerpo]) => cuerpo)) {
      // POST /api/recomendaciones delega la validación en su servicio, aquí simulado.
      if (ruta === "/api/recomendaciones") continue;
      const esAlta = ruta === "/api/usuarios"; // Ignora los campos desconocidos en vez de rechazarlos.
      for (const cuerpo of [null, [], {}, "texto", ...(esAlta ? [] : [{ ...valido, usuarioId: victima.id }])]) {
        const { estado } = await pedir(metodo, ruta, { cookie, cuerpo });
        // La lista de la ruta no existe: 404 también es un rechazo correcto.
        assert.ok([400, 404].includes(estado), `${metodo} ${ruta} ${JSON.stringify(cuerpo)}: ${estado}`);
      }
    }
    for (const malo of ["0", "-1", "abc", "%00", "%E0%A4%A", "..%2f..%2f.env", "1%20OR%201=1", "9".repeat(40)]) {
      for (const [metodo, ruta, cuerpo] of matriz({ lista: malo, cuenta: malo })) {
        const mala = ruta.replace("/603", `/${malo}`).replace("/604", `/${malo}`);
        if (!mala.includes(malo)) continue;
        const { estado } = await pedir(metodo, mala, { cookie, cuerpo });
        // Solo la consulta de disponibilidad delega el identificador en su servicio, aquí simulado.
        if (mala.endsWith("/disponibilidad")) continue;
        assert.ok([400, 404].includes(estado), `${metodo} ${mala}: ${estado}`);
      }
    }
    // Pedir los datos de otra cuenta por la consulta no cambia la identidad de la sesión.
    for (const [metodo, ruta, , permiso] of matriz().filter(([metodo]) => metodo === "GET")) {
      const { estado, texto } = await pedir(metodo, `${ruta}${ruta.includes("?") ? "&" : "?"}usuarioId=${victima.id}`, { cookie });
      assert.ok(estado === 400 || permiso || ["/api/perfil", "/api/sesion"].includes(ruta) && !texto.includes(victima.id), `${metodo} ${ruta}: ${estado}`);
    }
  });
});
