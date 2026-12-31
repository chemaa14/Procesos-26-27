import {
  RESENAS_POR_PAGINA, autorPublico, normalizarTexto, presentar, resenaNoEncontrada, situarPagina
} from "./resenas.js";
import { usuarioPreferenciasNoEncontrado, validarUsuarioPreferencias } from "./preferencias-plataformas.js";

const CAMPOS = `r.texto, r.spoilers, r.creada_en AS "creadaEn", r.editada_en AS "editadaEn"`;
// Reseñas de otras cuentas activas sobre la película.
const AJENAS = `FROM resenas r JOIN usuarios u ON u.id = r.usuario_id
  WHERE r.pelicula_id = $2 AND r.usuario_id <> $1 AND u.eliminado = FALSE`;

export class ResenasPostgres {
  constructor(pool) {
    this.pool = pool;
  }

  async exigirUsuario(usuarioId) {
    validarUsuarioPreferencias(usuarioId);
    const { rows: [usuario] } = await this.pool.query(
      "SELECT nombre FROM usuarios WHERE id = $1 AND eliminado = FALSE", [usuarioId]);
    if (!usuario) throw usuarioPreferenciasNoEncontrado();
    return usuario;
  }

  async listar(usuarioId, peliculaId, paginaPedida = 1, { conAutorId = false } = {}) {
    const usuario = await this.exigirUsuario(usuarioId);
    const datos = [usuarioId, peliculaId];
    const [{ rows: [propia] }, { rows: [{ total }] }] = await Promise.all([
      this.pool.query(`SELECT ${CAMPOS} FROM resenas r WHERE r.usuario_id = $1 AND r.pelicula_id = $2`, datos),
      this.pool.query(`SELECT count(*)::int AS total ${AJENAS}`, datos)
    ]);
    const situacion = situarPagina(total, paginaPedida);
    const { rows } = await this.pool.query(
      `SELECT u.id, u.nombre, ${CAMPOS} ${AJENAS} ORDER BY r.creada_en DESC, r.usuario_id LIMIT $3 OFFSET $4`,
      [...datos, RESENAS_POR_PAGINA, (situacion.pagina - 1) * RESENAS_POR_PAGINA]);
    return { autor: autorPublico(usuario.nombre), propia: propia ? presentar(propia) : null, ...situacion,
      resenas: rows.map(fila => ({ autor: autorPublico(fila.nombre), ...presentar(fila), ...(conAutorId && { autorId: fila.id }) })) };
  }

  async guardar(usuarioId, peliculaId, { texto: valor, spoilers }) {
    validarUsuarioPreferencias(usuarioId);
    const texto = normalizarTexto(valor);
    const { rows: [fila] } = await this.pool.query(
      `INSERT INTO resenas AS r (usuario_id, pelicula_id, texto, spoilers)
       SELECT id, $2, $3, $4 FROM usuarios WHERE id = $1 AND eliminado = FALSE
       ON CONFLICT (usuario_id, pelicula_id) DO UPDATE
         SET texto = EXCLUDED.texto, spoilers = EXCLUDED.spoilers, editada_en = clock_timestamp()
       RETURNING ${CAMPOS}`,
      [usuarioId, peliculaId, texto, spoilers]);
    if (!fila) throw usuarioPreferenciasNoEncontrado();
    return presentar(fila);
  }

  async borrar(usuarioId, peliculaId) {
    await this.exigirUsuario(usuarioId);
    await this.pool.query("DELETE FROM resenas WHERE usuario_id = $1 AND pelicula_id = $2", [usuarioId, peliculaId]);
  }

  // Moderación: quien llama comprueba antes que la cuenta es administradora.
  async retirar(autorId, peliculaId) {
    const { rowCount } = await this.pool.query(
      "DELETE FROM resenas WHERE usuario_id = $1 AND pelicula_id = $2", [autorId, peliculaId]);
    if (!rowCount) throw resenaNoEncontrada();
  }
}
