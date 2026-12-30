import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { crearPool } from "../Servidor/conexion.js";
import { Confirmaciones } from "../Servidor/confirmaciones.js";
import { ConfirmacionesPostgres } from "../Servidor/confirmaciones-postgres.js";
import { DatosUsuariosPostgres } from "../Servidor/datos-postgres.js";
import { ErrorLimite, LimitesPostgres, REGLAS } from "../Servidor/limites.js";
import { LogicaUsuarios } from "../Servidor/logica.js";

test("PostgreSQL: el límite es atómico entre instancias, caduca y no guarda el correo", async () => {
  const poolA = crearPool();
  const poolB = crearPool();
  const a = new LimitesPostgres(poolA, () => 1);
  const b = new LimitesPostgres(poolB, () => 0);
  const cuenta = `limite-${randomUUID()}@example.invalid`;
  const { maximo } = REGLAS.loginCuentaIp;
  const contar = () => poolA.query("SELECT clave_hash FROM limites_peticiones");
  try {
    const resultados = await Promise.allSettled(Array.from({ length: maximo + 6 },
      (_, i) => (i % 2 ? a : b).exigir("loginCuentaIp", cuenta)));
    assert.equal(resultados.filter(r => r.status === "fulfilled").length, maximo);
    assert.ok(resultados.filter(r => r.status === "rejected").every(r => r.reason instanceof ErrorLimite));
    assert.equal(JSON.stringify((await contar()).rows).includes(cuenta), false);

    await poolA.query("UPDATE limites_peticiones SET caduca_en = NOW() - INTERVAL '1 second'");
    await a.exigir("loginCuentaIp", cuenta);
    await b.olvidar("loginCuentaIp", cuenta);
    await b.exigir("loginCuentaIp", cuenta);
  } finally {
    await a.olvidar("loginCuentaIp", cuenta);
    await poolA.end(); await poolB.end();
  }
});

test("PostgreSQL: registrar un correo ajeno no permite quedarse con la cuenta", async () => {
  const pool = crearPool();
  const datos = new DatosUsuariosPostgres(pool);
  const logica = new LogicaUsuarios(datos);
  const enlaces = [];
  const confirmaciones = new Confirmaciones({
    repositorio: new ConfirmacionesPostgres(pool), urlPublica: "https://cinematch.example",
    correo: { enviar: async ({ enlace }) => enlaces.push(enlace.split("confirmar=")[1]) }
  });
  const email = `ajeno-${randomUUID()}@example.invalid`;
  const atacante = "clave-de-otra-persona", propia = "clave-de-su-propietaria";
  try {
    const { id } = await logica.registrar({ nombre: "Otra", email, password: atacante });
    await confirmaciones.solicitar(email);
    await assert.rejects(confirmaciones.confirmar(enlaces[0], propia), { codigo: "CONFIRMACION_PASSWORD" });

    // La propietaria se registra; si el tercero insiste, el enlace no le sirve a él.
    assert.equal((await logica.registrar({ nombre: "Ana", email, password: propia })).id, id);
    await confirmaciones.confirmar(enlaces[0], propia);
    assert.equal((await logica.autenticar({ email, password: propia })).id, id);
    await assert.rejects(logica.autenticar({ email, password: atacante }), { codigo: "CREDENCIALES_INVALIDAS" });
    await assert.rejects(logica.registrar({ nombre: "Otra", email, password: atacante }), { codigo: "EMAIL_DUPLICADO" });
    assert.equal(await datos.sustituirPendiente(id, "Otra", "hash"), null);
  } finally {
    await pool.query("DELETE FROM usuarios WHERE email = $1", [email]);
    await pool.end();
  }
});

test("PostgreSQL: Google adopta la cuenta pendiente y borra la contraseña ajena", async () => {
  const pool = crearPool();
  const datos = new DatosUsuariosPostgres(pool);
  const logica = new LogicaUsuarios(datos);
  const sub = `sub-${randomUUID()}`;
  const email = `${sub}@example.invalid`;
  try {
    const { id } = await logica.registrar({ nombre: "Otra", email, password: "clave-de-otra-persona" });
    const usuario = await logica.autenticarGoogle({ sub, email, nombre: "Ana", emailVerificado: true });
    assert.equal(usuario.id, id);
    assert.equal(usuario.confirmado, true);
    assert.equal(await datos.buscarHashPassword(id), null);
    assert.equal((await datos.buscarPorGoogleSub(sub)).id, id);
  } finally {
    await pool.query("DELETE FROM usuarios WHERE email = $1", [email]);
    await pool.end();
  }
});
