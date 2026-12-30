import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { LISTAS_MAXIMAS, LISTA_VISTAS, NOMBRE_VISTAS, PELICULAS_POR_LISTA, marcarVistas } from "../Servidor/listas.js";

const propias = async (listas, id) => (await listas.listar(id)).filter(lista => !lista.fija);

// Mismo contrato para memoria y PostgreSQL: { valoraciones, listas, ids, eliminar, cerrar }.
export function definirContratoOpiniones(crearContexto) {
  const prueba = (nombre, comprobar) => test(nombre, async () => {
    const ctx = await crearContexto();
    try { await comprobar(ctx); } finally { await ctx.cerrar(); }
  });

  prueba("valoraciones: una por cuenta y película, se cambia, se quita y no se mezcla", async ({ valoraciones: v, ids: [a, b] }) => {
    assert.equal(await v.obtener(a, 603), null);
    assert.equal(await v.guardar(a, 603, 1), 1);
    assert.equal(await v.guardar(a, 603, 10), 10);
    assert.equal(await v.obtener(a, 603), 10);
    assert.equal(await v.obtener(a, 604), null);
    assert.equal(await v.obtener(b, 603), null);
    await v.borrar(b, 603);
    assert.equal(await v.obtener(a, 603), 10);
    await v.borrar(a, 603);
    await v.borrar(a, 603);
    assert.equal(await v.obtener(a, 603), null);
  });

  prueba("valoraciones: fuera de 1 a 10 no altera lo guardado", async ({ valoraciones: v, ids: [a] }) => {
    await v.guardar(a, 603, 7);
    for (const mala of [0, 11, -1, 7.5, "7", null, undefined, NaN, [7]]) {
      await assert.rejects(v.guardar(a, 603, mala), { codigo: "VALORACION_INVALIDA" });
    }
    assert.equal(await v.obtener(a, 603), 7);
  });

  prueba("listas: crear, renombrar, añadir, quitar y borrar", async ({ listas, ids: [a] }) => {
    const una = await listas.crear(a, "  Quiero   ver ");
    assert.equal(una.nombre, "Quiero ver");
    const otra = await listas.crear(a, "Clásicos 🎬");
    await listas.anadir(a, una.id, 603);
    await listas.anadir(a, una.id, 11);
    assert.deepEqual((await listas.anadir(a, una.id, 603)).peliculas, [11, 603]);
    assert.deepEqual((await listas.quitar(a, una.id, 11)).peliculas, [603]);
    assert.deepEqual((await listas.quitar(a, una.id, 999)).peliculas, [603]);
    assert.equal((await listas.renombrar(a, una.id, "QUIERO VER")).nombre, "QUIERO VER");
    assert.deepEqual(await propias(listas, a), [
      { id: una.id, nombre: "QUIERO VER", peliculas: [603] }, { id: otra.id, nombre: "Clásicos 🎬", peliculas: [] }]);
    await listas.borrar(a, una.id);
    await assert.rejects(listas.obtener(a, una.id), { codigo: "LISTA_NO_ENCONTRADA" });
    assert.equal((await propias(listas, a)).length, 1);
  });

  prueba("listas: nombres repetidos o no válidos se rechazan", async ({ listas, ids: [a, b] }) => {
    const una = await listas.crear(a, "Acción");
    const otra = await listas.crear(a, "Otra");
    await assert.rejects(listas.crear(a, "ACCIÓN"), { codigo: "LISTA_DUPLICADA" });
    await assert.rejects(listas.renombrar(a, otra.id, " acción "), { codigo: "LISTA_DUPLICADA" });
    await listas.crear(b, "Acción");
    for (const malo of ["", "   ", "x".repeat(61), "a\nb", "a\u0000b", "\u202eabc", null, 5, {}]) {
      await assert.rejects(listas.crear(a, malo), { codigo: "LISTA_INVALIDA" });
      await assert.rejects(listas.renombrar(a, una.id, malo), { codigo: "LISTA_INVALIDA" });
    }
    assert.deepEqual((await propias(listas, a)).map(lista => lista.nombre), ["Acción", "Otra"]);
  });

  prueba("listas: otra cuenta no puede leerlas ni cambiarlas", async ({ listas, ids: [a, b] }) => {
    const { id } = await listas.crear(a, "Privada");
    await listas.anadir(a, id, 603);
    for (const ajena of [id, randomUUID(), "x' OR '1'='1"]) {
      for (const operacion of [() => listas.obtener(b, ajena), () => listas.renombrar(b, ajena, "Mía"),
        () => listas.borrar(b, ajena), () => listas.anadir(b, ajena, 1), () => listas.quitar(b, ajena, 603)]) {
        await assert.rejects(operacion(), { codigo: "LISTA_NO_ENCONTRADA" });
      }
    }
    assert.deepEqual(await propias(listas, b), []);
    assert.deepEqual(await propias(listas, a), [{ id, nombre: "Privada", peliculas: [603] }]);
  });

  prueba("listas: respeta los máximos aunque los cambios lleguen a la vez", async ({ listas, ids: [a] }) => {
    const creadas = await Promise.allSettled(
      Array.from({ length: LISTAS_MAXIMAS + 3 }, (_, i) => listas.crear(a, `Lista ${i}`)));
    assert.equal(creadas.filter(({ status }) => status === "fulfilled").length, LISTAS_MAXIMAS);
    assert.ok(creadas.filter(({ status }) => status === "rejected").every(({ reason }) => reason.codigo === "LISTA_LIMITE"));
    const [{ id }] = await propias(listas, a);
    for (let i = 1; i < PELICULAS_POR_LISTA; i++) await listas.anadir(a, id, i);
    const ultimas = await Promise.allSettled([501, 502, 503].map(pelicula => listas.anadir(a, id, pelicula)));
    assert.equal(ultimas.filter(({ status }) => status === "fulfilled").length, 1);
    assert.equal((await listas.obtener(a, id)).peliculas.length, PELICULAS_POR_LISTA);
    // Repetir una que ya está no cuenta como nueva.
    assert.equal((await listas.anadir(a, id, 1)).peliculas.length, PELICULAS_POR_LISTA);
  });

  prueba("vistas: todas las cuentas la tienen, no se mezcla y no se puede renombrar ni borrar", async ({ listas, ids: [a, b] }) => {
    const vacia = { id: LISTA_VISTAS, nombre: NOMBRE_VISTAS, fija: true, peliculas: [] };
    assert.deepEqual(await listas.listar(a), [vacia]);
    assert.deepEqual(await listas.obtener(b, LISTA_VISTAS), vacia);
    await listas.anadir(a, LISTA_VISTAS, 603);
    await Promise.all([listas.anadir(a, LISTA_VISTAS, 11), listas.anadir(a, LISTA_VISTAS, 11)]);
    assert.deepEqual((await listas.anadir(a, LISTA_VISTAS, 603)).peliculas, [11, 603]);
    assert.deepEqual(await listas.obtener(b, LISTA_VISTAS), vacia);
    await listas.quitar(b, LISTA_VISTAS, 603);
    assert.deepEqual((await listas.quitar(a, LISTA_VISTAS, 11)).peliculas, [603]);
    await assert.rejects(listas.renombrar(a, LISTA_VISTAS, "Otra"), { codigo: "LISTA_FIJA" });
    await assert.rejects(listas.borrar(a, LISTA_VISTAS), { codigo: "LISTA_FIJA" });
    await assert.rejects(listas.crear(a, " PELÍCULAS  vistas"), { codigo: "LISTA_DUPLICADA" });
    // No gasta una de las listas propias y admite más de 100 películas.
    for (let i = 0; i < LISTAS_MAXIMAS; i++) await listas.crear(a, `Lista ${i}`);
    assert.ok(await marcarVistas(listas, a, Array.from({ length: PELICULAS_POR_LISTA + 1 }, (_, i) => i + 1000)));
    assert.equal((await listas.listar(a))[0].peliculas.length, PELICULAS_POR_LISTA + 2);
  });

  prueba("valoraciones y listas: una cuenta eliminada o desconocida no accede", async ({ valoraciones, listas, ids: [a], eliminar }) => {
    const { id } = await listas.crear(a, "Lista");
    await valoraciones.guardar(a, 1, 5);
    await eliminar(a);
    for (const cuenta of [a, "desconocido'; SELECT 1; --"]) {
      for (const operacion of [() => valoraciones.obtener(cuenta, 1), () => valoraciones.guardar(cuenta, 1, 5),
        () => valoraciones.borrar(cuenta, 1), () => listas.listar(cuenta), () => listas.crear(cuenta, "Nueva"),
        () => listas.anadir(cuenta, id, 1), () => listas.anadir(cuenta, LISTA_VISTAS, 1), () => listas.borrar(cuenta, id)]) {
        await assert.rejects(operacion(), { codigo: "USUARIO_NO_ENCONTRADO" });
      }
    }
  });
}
