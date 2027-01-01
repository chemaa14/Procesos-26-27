import test from "node:test";
import assert from "node:assert/strict";
import { SECCIONES, crearNavegacion, direccion, leerRuta } from "../Cliente/navegacion.js";
import { crearVentana } from "../integracion/ventana-falsa.js";

const ana = { id: "ana", rol: "usuario" }, admin = { id: "jefa", rol: "administrador" };

function preparar(href) {
  const ventana = crearVentana(href), cambios = [];
  const navegacion = crearNavegacion(ventana, { alCambiar: (ruta, anterior) =>
    cambios.push([direccion(ruta), anterior && direccion(anterior)]) });
  return { ventana, navegacion, cambios, hash: () => new URL(ventana.location.href).hash };
}

test("navegación: solo acepta apartados conocidos y fichas con identificador válido", () => {
  for (const seccion of Object.keys(SECCIONES)) assert.deepEqual(leerRuta(direccion({ seccion })), { seccion });
  assert.deepEqual(leerRuta("#/pelicula/603"), { seccion: "pelicula", peliculaId: 603 });
  for (const malo of ["", "#", "#contenido", "#/", "#/otra", "#/constructor", "#/listas/1", "#/pelicula", "#/pelicula/0",
    "#/pelicula/-1", "#/pelicula/1e3", "#/pelicula/12345678901", "#/pelicula/1/2", "#/pelicula/<img>", "#x/listas"]) {
    assert.equal(leerRuta(malo), null, malo);
  }
});

test("navegación: enlaces, Atrás y Volver recorren los apartados", () => {
  const { ventana, navegacion, cambios, hash } = preparar();
  navegacion.cambiarUsuario(ana);
  assert.equal(ventana.entradas.length, 1); // La portada no añade una entrada de más.
  ventana.irAEnlace("#/listas");
  navegacion.ir({ seccion: "pelicula", peliculaId: 7 });
  navegacion.ir({ seccion: "pelicula", peliculaId: 7 });
  navegacion.volver();
  assert.equal(hash(), "#/listas");
  ventana.history.back();
  assert.deepEqual(cambios, [["#/buscar", null], ["#/listas", "#/buscar"], ["#/pelicula/7", "#/listas"],
    ["#/listas", "#/pelicula/7"], ["#/buscar", "#/listas"]]);
});

test("navegación: una ficha abierta desde un enlace directo vuelve a la portada", () => {
  const { navegacion, hash } = preparar("http://localhost/#/pelicula/603");
  navegacion.cambiarUsuario(ana);
  assert.deepEqual(navegacion.ruta, { seccion: "pelicula", peliculaId: 603 });
  navegacion.volver();
  assert.equal(hash(), "#/buscar");
});

test("navegación: sin sesión no se muestra nada y al entrar se respeta la dirección pedida", () => {
  const { ventana, navegacion, cambios, hash } = preparar("http://localhost/#/plataformas");
  ventana.irAEnlace("#/listas");
  assert.deepEqual(cambios, []);
  navegacion.cambiarUsuario(ana);
  assert.deepEqual(cambios, [["#/listas", null]]);
  navegacion.cambiarUsuario(null);
  navegacion.olvidar();
  assert.equal(hash(), "");
  navegacion.cambiarUsuario(admin);
  assert.deepEqual(cambios.at(-1), ["#/buscar", null]);
});

test("navegación: el apartado de usuarios exige el rol y se cierra si se pierde", () => {
  const { ventana, navegacion, hash } = preparar("http://localhost/#/admin");
  navegacion.cambiarUsuario(ana);
  assert.equal(hash(), "#/buscar");
  navegacion.cambiarUsuario(admin);
  ventana.irAEnlace("#/admin");
  assert.equal(navegacion.ruta.seccion, "admin");
  navegacion.cambiarUsuario({ ...admin, rol: "usuario" });
  assert.equal(navegacion.ruta.seccion, "buscar");
});

test("navegación: un enlace del correo en la misma pestaña se procesa recargando, sin perder el código", () => {
  const { ventana, navegacion, hash } = preparar();
  navegacion.cambiarUsuario(ana);
  ventana.irAEnlace(`#recuperar=${"a".repeat(64)}`);
  assert.equal(ventana.recargas, 1);
  assert.ok(hash().startsWith("#recuperar="));
});
