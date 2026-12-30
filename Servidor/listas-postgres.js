import { randomUUID } from "node:crypto";
import {
  LISTAS_MAXIMAS, LISTA_VISTAS, PELICULAS_POR_LISTA, VISTAS_MAXIMAS, claveNombreLista, crearListaVistas,
  errorLista, exigirListaPropia, normalizarNombreLista, validarIdLista
} from "./listas.js";
import { usuarioPreferenciasNoEncontrado, validarUsuarioPreferencias } from "./preferencias-plataformas.js";

const CONSULTA = `
  SELECT l.id, l.nombre,
    COALESCE(array_agg(p.pelicula_id ORDER BY p.anadida_en DESC, p.pelicula_id)
      FILTER (WHERE p.pelicula_id IS NOT NULL), '{}') AS peliculas
  FROM listas l LEFT JOIN listas_peliculas p ON p.lista_id = l.id
  WHERE l.usuario_id = $1 AND ($2::text IS NULL OR l.id = $2)
  GROUP BY l.id ORDER BY l.creada_en, l.id`;

async function leerVistas(conexion, usuarioId) {
  const { rows } = await conexion.query(
    "SELECT pelicula_id FROM peliculas_vistas WHERE usuario_id = $1 ORDER BY anadida_en DESC, pelicula_id", [usuarioId]);
  return crearListaVistas(rows.map(fila => fila.pelicula_id));
}

// Dónde guarda sus películas cada lista. Son nombres fijos, nunca datos recibidos.
const destino = (usuarioId, id) => id === LISTA_VISTAS
  ? { tabla: "peliculas_vistas", columna: "usuario_id", clave: usuarioId, maximo: VISTAS_MAXIMAS }
  : { tabla: "listas_peliculas", columna: "lista_id", clave: id, maximo: PELICULAS_POR_LISTA };

export class ListasPostgres {
  constructor(pool) {
    this.pool = pool;
  }

  async listar(usuarioId) {
    validarUsuarioPreferencias(usuarioId);
    const { rows: [usuario] } = await this.pool.query(
      "SELECT id FROM usuarios WHERE id = $1 AND eliminado = FALSE", [usuarioId]);
    if (!usuario) throw usuarioPreferenciasNoEncontrado();
    const { rows } = await this.pool.query(CONSULTA, [usuarioId, null]);
    return [await leerVistas(this.pool, usuarioId), ...rows];
  }

  async obtener(usuarioId, id) {
    validarIdLista(id);
    const lista = (await this.listar(usuarioId)).find(otra => otra.id === id);
    if (!lista) throw errorLista.noEncontrada();
    return lista;
  }

  // Bloquea la cuenta: los límites se cumplen aunque lleguen cambios simultáneos.
  async cambiar(usuarioId, id, operacion) {
    validarUsuarioPreferencias(usuarioId);
    if (id !== null) validarIdLista(id);
    const cliente = await this.pool.connect();
    let descartar = false;
    try {
      await cliente.query("BEGIN");
      const usuario = await cliente.query(
        "SELECT id FROM usuarios WHERE id = $1 AND eliminado = FALSE FOR UPDATE", [usuarioId]);
      if (!usuario.rows.length) throw usuarioPreferenciasNoEncontrado();
      if (id !== null && id !== LISTA_VISTAS) {
        const lista = await cliente.query(
          "SELECT id FROM listas WHERE id = $1 AND usuario_id = $2", [id, usuarioId]);
        if (!lista.rows.length) throw errorLista.noEncontrada();
      }
      const idFinal = await operacion(cliente) ?? id;
      const resultado = id === LISTA_VISTAS ? await leerVistas(cliente, usuarioId)
        : (await cliente.query(CONSULTA, [usuarioId, idFinal])).rows[0];
      await cliente.query("COMMIT");
      return resultado;
    } catch (error) {
      try { await cliente.query("ROLLBACK"); }
      catch { descartar = true; }
      if (error?.code === "23505" && error.constraint === "listas_usuario_id_nombre_clave_key") {
        throw errorLista.duplicada();
      }
      throw error;
    } finally {
      cliente.release(descartar);
    }
  }

  async crear(usuarioId, valor) {
    const nombre = normalizarNombreLista(valor);
    return this.cambiar(usuarioId, null, async cliente => {
      const { rows: [{ total }] } = await cliente.query(
        "SELECT count(*)::int AS total FROM listas WHERE usuario_id = $1", [usuarioId]);
      if (total >= LISTAS_MAXIMAS) throw errorLista.demasiadas();
      const id = randomUUID();
      await cliente.query(
        "INSERT INTO listas (id, usuario_id, nombre, nombre_clave) VALUES ($1, $2, $3, $4)",
        [id, usuarioId, nombre, claveNombreLista(nombre)]);
      return id;
    });
  }

  async renombrar(usuarioId, id, valor) {
    exigirListaPropia(id);
    const nombre = normalizarNombreLista(valor);
    return this.cambiar(usuarioId, id, async cliente => {
      await cliente.query("UPDATE listas SET nombre = $2, nombre_clave = $3 WHERE id = $1",
        [id, nombre, claveNombreLista(nombre)]);
    });
  }

  async borrar(usuarioId, id) {
    exigirListaPropia(id);
    await this.cambiar(usuarioId, id, async cliente => {
      await cliente.query("DELETE FROM listas WHERE id = $1", [id]);
    });
  }

  async anadir(usuarioId, id, peliculaId) {
    const { tabla, columna, clave, maximo } = destino(usuarioId, id);
    return this.cambiar(usuarioId, id, async cliente => {
      const { rows: [{ total, repetida }] } = await cliente.query(
        `SELECT count(*)::int AS total, COALESCE(bool_or(pelicula_id = $2), FALSE) AS repetida
         FROM ${tabla} WHERE ${columna} = $1`, [clave, peliculaId]);
      if (repetida) return;
      if (total >= maximo) throw errorLista.llena(id);
      await cliente.query(`INSERT INTO ${tabla} (${columna}, pelicula_id) VALUES ($1, $2)`, [clave, peliculaId]);
    });
  }

  async quitar(usuarioId, id, peliculaId) {
    const { tabla, columna, clave } = destino(usuarioId, id);
    return this.cambiar(usuarioId, id, async cliente => {
      await cliente.query(`DELETE FROM ${tabla} WHERE ${columna} = $1 AND pelicula_id = $2`, [clave, peliculaId]);
    });
  }
}
