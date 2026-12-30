import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { crearPool } from "../Servidor/conexion.js";
import { ValoracionesPostgres } from "../Servidor/valoraciones-postgres.js";
import { ListasPostgres } from "../Servidor/listas-postgres.js";
import { LISTA_VISTAS, VISTAS_MAXIMAS, marcarVistas } from "../Servidor/listas.js";
import { definirContratoOpiniones } from "./contrato-opiniones.js";

async function crearContexto() {
  const pool = crearPool();
  const ids = [randomUUID(), randomUUID()];
  for (const id of ids) await pool.query(
    "INSERT INTO usuarios(id,nombre,email,confirmado) VALUES($1,'Prueba',$2,TRUE)", [id, `${id}@example.invalid`]);
  return {
    pool, ids, valoraciones: new ValoracionesPostgres(pool), listas: new ListasPostgres(pool),
    async eliminar(id) { await pool.query("UPDATE usuarios SET eliminado=TRUE WHERE id=$1", [id]); },
    async cerrar() {
      try { await pool.query("DELETE FROM usuarios WHERE id=ANY($1::text[])", [ids]); }
      finally { await pool.end(); }
    }
  };
}

definirContratoOpiniones(crearContexto);

test("PostgreSQL: valoraciones simultáneas dejan una sola fila y persisten entre conexiones", async () => {
  const ctx = await crearContexto();
  const segundo = crearPool();
  try {
    const otro = new ValoracionesPostgres(segundo);
    await Promise.all([1, 2, 3, 4, 5, 6].map(n => (n % 2 ? otro : ctx.valoraciones).guardar(ctx.ids[0], 603, n)));
    const { rows } = await segundo.query("SELECT puntuacion FROM valoraciones WHERE usuario_id=$1", [ctx.ids[0]]);
    assert.equal(rows.length, 1);
    assert.equal(await ctx.valoraciones.obtener(ctx.ids[0], 603), rows[0].puntuacion);
  } finally { await segundo.end(); await ctx.cerrar(); }
});

test("PostgreSQL: las restricciones protegen puntuación, nombres y propiedad", async () => {
  const ctx = await crearContexto();
  try {
    const [id] = ctx.ids;
    const valorar = (...v) => ctx.pool.query("INSERT INTO valoraciones(usuario_id,pelicula_id,puntuacion) VALUES($1,$2,$3)", v);
    await assert.rejects(valorar(id, 1, 0), { code: "23514" });
    await assert.rejects(valorar(id, 1, 11), { code: "23514" });
    await assert.rejects(valorar(id, 0, 5), { code: "23514" });
    await assert.rejects(valorar("desconocido", 1, 5), { code: "23503" });
    const lista = await ctx.listas.crear(id, "Una");
    await ctx.listas.anadir(id, lista.id, 5);
    const crear = (...v) => ctx.pool.query("INSERT INTO listas(id,usuario_id,nombre,nombre_clave) VALUES($1,$2,$3,$4)", v);
    await assert.rejects(crear(randomUUID(), id, "", ""), { code: "23514" });
    await assert.rejects(crear(randomUUID(), id, "una", "una"), { code: "23505" });
    // Borrar la lista arrastra sus películas.
    await ctx.listas.borrar(id, lista.id);
    const { rows } = await ctx.pool.query("SELECT 1 FROM listas_peliculas WHERE lista_id=$1", [lista.id]);
    assert.equal(rows.length, 0);
  } finally { await ctx.cerrar(); }
});

test("PostgreSQL: «Películas vistas» respeta su máximo ante cambios simultáneos", async () => {
  const ctx = await crearContexto();
  try {
    const [id] = ctx.ids;
    await ctx.pool.query(`INSERT INTO peliculas_vistas(usuario_id,pelicula_id)
      SELECT $1, n FROM generate_series(1, $2::int) n`, [id, VISTAS_MAXIMAS - 1]);
    const marcas = await Promise.all([9001, 9002, 9003].map(n => marcarVistas(ctx.listas, id, [n])));
    assert.equal(marcas.filter(Boolean).length, 1);
    assert.equal((await ctx.listas.obtener(id, LISTA_VISTAS)).peliculas.length, VISTAS_MAXIMAS);
  } finally { await ctx.cerrar(); }
});
