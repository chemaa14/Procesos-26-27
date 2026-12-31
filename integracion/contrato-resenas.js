import test from "node:test";
import assert from "node:assert/strict";
import { RESENAS_POR_PAGINA, RESENA_MAXIMA } from "../Servidor/resenas.js";

// Película propia de cada ejecución: la base puede tener reseñas de otras.
const PELICULA = 1_000_000_000 + Math.floor(Math.random() * 1_000_000_000);
const resena = (texto, spoilers = false) => ({ texto, spoilers });

// Mismo contrato para memoria y PostgreSQL. ids: Ana, Luis y una cuenta cuyo nombre es su correo.
export function definirContratoResenas(crearContexto) {
  const prueba = (nombre, comprobar) => test(nombre, async () => {
    const ctx = await crearContexto();
    try { await comprobar(ctx); } finally { await ctx.cerrar(); }
  });

  prueba("reseñas: publicar, editar y borrar la propia sin tocar las demás", async ({ resenas, ids: [ana, luis] }) => {
    assert.deepEqual(await resenas.listar(ana, PELICULA),
      { autor: "Ana", propia: null, total: 0, totalPaginas: 1, pagina: 1, resenas: [] });
    const nueva = await resenas.guardar(ana, PELICULA, resena("  Hola\r\n\r\n\r\n\r\n<b>mundo</b> 🎬  "));
    assert.equal(nueva.texto, "Hola\n\n<b>mundo</b> 🎬");
    assert.equal(nueva.editada, false);
    await resenas.guardar(luis, PELICULA, resena("El final", true));
    await resenas.guardar(ana, PELICULA + 1, resena("Otra película"));
    const editada = await resenas.guardar(ana, PELICULA, resena("Corregida", true));
    assert.deepEqual(editada, { texto: "Corregida", spoilers: true, fecha: nueva.fecha, editada: true });
    await resenas.borrar(luis, PELICULA);
    await resenas.borrar(luis, PELICULA);
    const { propia, total } = await resenas.listar(ana, PELICULA);
    assert.deepEqual([propia, total], [editada, 0]);
    assert.equal((await resenas.listar(luis, PELICULA)).resenas[0].texto, "Corregida");
    assert.equal((await resenas.listar(ana, PELICULA + 1)).propia.texto, "Otra película");
  });

  prueba("reseñas: solo se publican nombre, texto, spoilers y fecha; nunca el correo", async ({ resenas, ids: [ana, , correo] }) => {
    await resenas.guardar(correo, PELICULA, resena("Buena"));
    const lista = await resenas.listar(ana, PELICULA);
    assert.deepEqual(Object.keys(lista.resenas[0]).sort(), ["autor", "editada", "fecha", "spoilers", "texto"]);
    assert.equal(lista.resenas[0].autor, "Usuario de CineMatch");
    assert.ok(!JSON.stringify(lista).includes("@") && !JSON.stringify(lista).includes(correo));
    assert.equal((await resenas.listar(correo, PELICULA)).autor, "Usuario de CineMatch");
  });

  prueba("reseñas: vacías, largas o con caracteres ocultos no alteran la guardada", async ({ resenas, ids: [ana] }) => {
    await resenas.guardar(ana, PELICULA, resena("Original"));
    for (const malo of ["", " \n\t ", "\u200b\u200b", "x".repeat(RESENA_MAXIMA + 1), "a\u0000b", "\u202eabc", "\ud800", null, 5, {}]) {
      await assert.rejects(resenas.guardar(ana, PELICULA, resena(malo)), { codigo: "RESENA_INVALIDA" });
    }
    assert.equal((await resenas.listar(ana, PELICULA)).propia.texto, "Original");
    // El máximo cuenta caracteres, no bytes.
    assert.equal([...(await resenas.guardar(ana, PELICULA, resena("🎬".repeat(RESENA_MAXIMA)))).texto].length, RESENA_MAXIMA);
  });

  prueba("reseñas: páginas de la más reciente a la más antigua", async ({ resenas, ids: [ana], crearCuentas }) => {
    const cuentas = await crearCuentas(RESENAS_POR_PAGINA + 1);
    for (const [i, id] of cuentas.entries()) await resenas.guardar(id, PELICULA, resena(`N${i}`));
    await resenas.guardar(cuentas[0], PELICULA, resena("N0 editada")); // Editar no la sube.
    const primera = await resenas.listar(ana, PELICULA, 1);
    assert.deepEqual([primera.total, primera.totalPaginas, primera.resenas.length], [RESENAS_POR_PAGINA + 1, 2, RESENAS_POR_PAGINA]);
    assert.equal(primera.resenas[0].texto, `N${RESENAS_POR_PAGINA}`);
    assert.deepEqual((await resenas.listar(ana, PELICULA, 2)).resenas.map(r => r.texto), ["N0 editada"]);
    assert.equal((await resenas.listar(ana, PELICULA, 99)).pagina, 2);
  });

  prueba("reseñas: la moderación retira solo la indicada y el identificador se da solo si se pide", async ({ resenas, ids: [ana, luis] }) => {
    await resenas.guardar(luis, PELICULA, resena("Ofensiva"));
    await resenas.guardar(luis, PELICULA + 1, resena("Correcta"));
    await resenas.guardar(ana, PELICULA, resena("De Ana"));
    assert.ok(!("autorId" in (await resenas.listar(ana, PELICULA)).resenas[0]));
    assert.equal((await resenas.listar(ana, PELICULA, 1, { conAutorId: true })).resenas[0].autorId, luis);
    await resenas.retirar(luis, PELICULA);
    await assert.rejects(resenas.retirar(luis, PELICULA), { codigo: "RESENA_NO_ENCONTRADA" });
    await assert.rejects(resenas.retirar("x' OR '1'='1", PELICULA), { codigo: "RESENA_NO_ENCONTRADA" });
    assert.equal((await resenas.listar(luis, PELICULA)).propia, null);
    assert.equal((await resenas.listar(luis, PELICULA + 1)).propia.texto, "Correcta");
    assert.equal((await resenas.listar(ana, PELICULA)).propia.texto, "De Ana");
  });

  prueba("reseñas: las de una cuenta eliminada desaparecen y no puede volver a escribir", async ({ resenas, ids: [ana, luis], eliminar }) => {
    await resenas.guardar(ana, PELICULA, resena("De Ana"));
    await eliminar(ana);
    assert.equal((await resenas.listar(luis, PELICULA)).total, 0);
    for (const cuenta of [ana, "desconocido'; SELECT 1; --"]) {
      for (const operacion of [() => resenas.listar(cuenta, PELICULA), () => resenas.guardar(cuenta, PELICULA, resena("x")),
        () => resenas.borrar(cuenta, PELICULA)]) {
        await assert.rejects(operacion(), { codigo: "USUARIO_NO_ENCONTRADO" });
      }
    }
  });
}
