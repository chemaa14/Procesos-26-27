import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { crearPool } from "../Servidor/conexion.js";
import { ResenasPostgres } from "../Servidor/resenas-postgres.js";
import { definirContratoResenas } from "./contrato-resenas.js";

async function crearContexto() {
  const pool = crearPool(), ids = [];
  const crear = async nombre => {
    const id = randomUUID();
    ids.push(id);
    await pool.query("INSERT INTO usuarios(id,nombre,email,confirmado) VALUES($1,$2,$3,TRUE)",
      [id, nombre ?? `${id}@example.invalid`, `${id}@example.invalid`]);
    return id;
  };
  await crear("Ana");
  await crear("Luis");
  await crear();
  return {
    pool, ids, resenas: new ResenasPostgres(pool),
    async crearCuentas(n) { const nuevas = []; for (let i = 0; i < n; i++) nuevas.push(await crear(`Cuenta ${i}`)); return nuevas; },
    async eliminar(id) { await pool.query("UPDATE usuarios SET eliminado=TRUE WHERE id=$1", [id]); },
    async cerrar() {
      try { await pool.query("DELETE FROM usuarios WHERE id=ANY($1::text[])", [ids]); }
      finally { await pool.end(); }
    }
  };
}

definirContratoResenas(crearContexto);

test("PostgreSQL: publicaciones simultáneas dejan una reseña y las restricciones la protegen", async () => {
  const ctx = await crearContexto();
  try {
    const [id] = ctx.ids;
    await Promise.all([1, 2, 3, 4].map(n => ctx.resenas.guardar(id, 603, { texto: `T${n}`, spoilers: false })));
    const { rows } = await ctx.pool.query("SELECT texto FROM resenas WHERE usuario_id=$1", [id]);
    assert.equal(rows.length, 1);
    const insertar = (...v) => ctx.pool.query("INSERT INTO resenas(usuario_id,pelicula_id,texto) VALUES($1,$2,$3)", v);
    await assert.rejects(insertar(id, 1, ""), { code: "23514" });
    await assert.rejects(insertar(id, 1, "x".repeat(2001)), { code: "23514" });
    await assert.rejects(insertar(id, 0, "x"), { code: "23514" });
    await assert.rejects(insertar("desconocido", 1, "x"), { code: "23503" });
  } finally { await ctx.cerrar(); }
});
