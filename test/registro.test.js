import test from "node:test";
import assert from "node:assert/strict";

import { DatosUsuarios } from "../Servidor/datos.js";
import { LogicaUsuarios } from "../Servidor/logica.js";
import { verificarPassword } from "../Servidor/passwords.js";

const PASSWORD = "Mi frase secreta para CineMatch";

function preparar() {
  const datos = new DatosUsuarios();
  const logica = new LogicaUsuarios(datos);

  return { datos, logica };
}

test("registra un usuario pendiente y almacena su hash por separado", async () => {
  const { datos, logica } = preparar();

  const usuario = await logica.registrar({
    nombre: " Ana ",
    email: " ANA@example.com ",
    password: PASSWORD
  });

  assert.equal(usuario.nombre, "Ana");
  assert.equal(usuario.email, "ana@example.com");
  assert.equal(usuario.confirmado, false);
  assert.equal((await logica.estaActivo(usuario.id)), false);

  const hash = (await datos.buscarHashPassword(usuario.id));

  assert.equal(typeof hash, "string");
  assert.notEqual(hash, PASSWORD);
  assert.equal(await verificarPassword(PASSWORD, hash), true);

  // Ninguna consulta de usuarios debe devolver credenciales.
  for (const resultado of [
    usuario,
    (await logica.obtener(usuario.id)),
    ...(await logica.listar()),
    (await datos.buscarPorId(usuario.id)),
    (await datos.buscarPorEmail(usuario.email)),
    ...(await datos.listar())
  ]) {
    assert.deepEqual(
      Object.keys(resultado).sort(),
      ["id", "nombre", "email", "confirmado", "eliminado", "rol"].sort()
    );
  }
});

test("rechaza una contraseña inválida sin crear el usuario", async () => {
  const { logica } = preparar();

  await assert.rejects(
    () => logica.registrar({
      nombre: "Ana",
      email: "ana@example.com",
      password: "corta"
    }),
    { codigo: "PASSWORD_INVALIDA" }
  );

  assert.deepEqual((await logica.listar()), []);
});

test("rechaza un registro duplicado sin cambiar la contraseña original", async () => {
  const { datos, logica } = preparar();

  const usuario = await logica.registrar({
    nombre: "Ana",
    email: "ana@example.com",
    password: PASSWORD
  });
  await logica.confirmar(usuario.id);

  const hashOriginal = (await datos.buscarHashPassword(usuario.id));

  await assert.rejects(
    () => logica.registrar({
      nombre: "Otra Ana",
      email: " ANA@example.com ",
      password: "Una contraseña completamente distinta"
    }),
    { codigo: "EMAIL_DUPLICADO" }
  );

  assert.equal((await logica.listar()).length, 1);
  assert.equal(
    (await datos.buscarHashPassword(usuario.id)),
    hashOriginal
  );
});

test("un nuevo registro sustituye a la cuenta sin confirmar del mismo correo", async () => {
  const { datos, logica } = preparar();
  const ajena = await logica.registrar({ nombre: "Otra persona", email: "ana@example.com", password: "clave-de-otra-persona" });
  const propia = await logica.registrar({ nombre: "Ana", email: "ana@example.com", password: PASSWORD });

  assert.equal(propia.id, ajena.id);
  assert.equal(propia.nombre, "Ana");
  const hash = await datos.buscarHashPassword(propia.id);
  assert.equal(await verificarPassword(PASSWORD, hash), true);
  assert.equal(await verificarPassword("clave-de-otra-persona", hash), false);
});

test("rechaza nombres, correos y contraseñas peligrosos", async () => {
  const { logica } = preparar();
  const base = { nombre: "Ana", email: "ana@example.com", password: PASSWORD };
  for (const nombre of ["a\u0000b", "a\u202Eb", "a\nb", "A".repeat(81)]) {
    await assert.rejects(logica.registrar({ ...base, nombre }), { codigo: "NOMBRE_INVALIDO" });
  }
  for (const email of ["a\u0000@b.es", "a,otra@b.es", "<a>@b.es", `${"a".repeat(250)}@b.es`]) {
    await assert.rejects(logica.registrar({ ...base, email }), { codigo: "EMAIL_INVALIDO" });
    await assert.rejects(logica.autenticar({ ...base, email }), { codigo: "CREDENCIALES_INVALIDAS" });
  }
  for (const password of ["12345678", "Password123", "aaaaaaaaaa", "ana@example.com"]) {
    await assert.rejects(logica.registrar({ ...base, password }), { codigo: "PASSWORD_INVALIDA" });
  }
  assert.deepEqual(await logica.listar(), []);
});
