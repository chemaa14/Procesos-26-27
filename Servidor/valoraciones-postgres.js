import { validarPuntuacion } from "./valoraciones.js";
import { usuarioPreferenciasNoEncontrado, validarUsuarioPreferencias } from "./preferencias-plataformas.js";

export class ValoracionesPostgres {
  constructor(pool) {
    this.pool = pool;
  }

  async obtener(usuarioId, peliculaId) {
    validarUsuarioPreferencias(usuarioId);
    const { rows: [fila] } = await this.pool.query(
      `SELECT v.puntuacion FROM usuarios u
       LEFT JOIN valoraciones v ON v.usuario_id = u.id AND v.pelicula_id = $2
       WHERE u.id = $1 AND u.eliminado = FALSE`,
      [usuarioId, peliculaId]
    );
    if (!fila) throw usuarioPreferenciasNoEncontrado();
    return fila.puntuacion;
  }

  async guardar(usuarioId, peliculaId, puntuacion) {
    validarUsuarioPreferencias(usuarioId);
    validarPuntuacion(puntuacion);
    const { rows: [fila] } = await this.pool.query(
      `INSERT INTO valoraciones (usuario_id, pelicula_id, puntuacion)
       SELECT id, $2, $3 FROM usuarios WHERE id = $1 AND eliminado = FALSE
       ON CONFLICT (usuario_id, pelicula_id) DO UPDATE
         SET puntuacion = EXCLUDED.puntuacion, actualizada_en = clock_timestamp()
       RETURNING puntuacion`,
      [usuarioId, peliculaId, puntuacion]
    );
    if (!fila) throw usuarioPreferenciasNoEncontrado();
    return fila.puntuacion;
  }

  async borrar(usuarioId, peliculaId) {
    // Comprueba la cuenta aunque no haya nada que borrar.
    await this.obtener(usuarioId, peliculaId);
    await this.pool.query(
      "DELETE FROM valoraciones WHERE usuario_id = $1 AND pelicula_id = $2",
      [usuarioId, peliculaId]
    );
  }
}
