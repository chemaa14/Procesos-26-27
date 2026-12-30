import { ErrorDatos } from "./errores-datos.js";

const CAMPOS = "id, nombre, email, confirmado, eliminado, rol";

export class DatosUsuariosPostgres {
  constructor(pool) {
    this.pool = pool;
  }

  async buscarPorGoogleSub(sub) {
    const { rows } = await this.pool.query(`SELECT ${CAMPOS} FROM usuarios WHERE google_sub = $1 AND eliminado = FALSE`, [sub]);
    return rows[0] ?? null;
  }

  async crearConGoogle(usuario, sub) {
    try {
      const { rows } = await this.pool.query(
        `INSERT INTO usuarios (id, nombre, email, confirmado, eliminado, rol, google_sub)
         VALUES ($1, $2, $3, TRUE, FALSE, 'usuario', $4) RETURNING ${CAMPOS}`,
        [usuario.id, usuario.nombre, usuario.email, sub]
      );
      return rows[0];
    } catch (error) {
      if (error.code === "23505" && error.constraint === "usuarios_google_sub_unico") {
        throw new ErrorDatos("GOOGLE_DUPLICADO", "Identidad existente.");
      }
      if (error.code === "23505" && error.constraint === "usuarios_email_unico") {
        throw new ErrorDatos("EMAIL_DUPLICADO", "Correo existente.");
      }
      throw error;
    }
  }

  async guardar(usuario) {
    try {
      const resultado = await this.pool.query(
        `INSERT INTO usuarios
          (id, nombre, email, confirmado, eliminado, rol)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           nombre = EXCLUDED.nombre,
           email = EXCLUDED.email,
           confirmado = EXCLUDED.confirmado,
           eliminado = EXCLUDED.eliminado,
           rol = EXCLUDED.rol
         RETURNING ${CAMPOS}`,
        [
          usuario.id,
          usuario.nombre,
          usuario.email,
          usuario.confirmado,
          usuario.eliminado,
          usuario.rol ?? "usuario"
        ]
      );

      return resultado.rows[0];
    } catch (error) {
      if (
        error.code === "23505" &&
        error.constraint === "usuarios_email_unico"
      ) {
        throw new ErrorDatos(
          "EMAIL_DUPLICADO",
          "Ya existe un usuario con ese correo."
        );
      }

      throw error;
    }
  }

  async buscarPorId(id) {
    const resultado = await this.pool.query(
      `SELECT ${CAMPOS} FROM usuarios WHERE id = $1`,
      [id]
    );

    return resultado.rows[0] ?? null;
  }

  async buscarPorEmail(email) {
    const resultado = await this.pool.query(
      `SELECT ${CAMPOS} FROM usuarios WHERE email = $1 AND eliminado = FALSE`,
      [email]
    );

    return resultado.rows[0] ?? null;
  }

  async listar() {
    const resultado = await this.pool.query(
      `SELECT ${CAMPOS} FROM usuarios ORDER BY orden`
    );

    return resultado.rows;
  }

  async guardarHashPassword(id, hash) {
    const resultado = await this.pool.query(
      "UPDATE usuarios SET password_hash = $2 WHERE id = $1",
      [id, hash]
    );

    if (resultado.rowCount === 0) {
      throw new ErrorDatos(
        "USUARIO_NO_ENCONTRADO",
        "El usuario no existe."
      );
    }
  }

  // El WHERE repite el estado: otra petición puede haber confirmado la cuenta.
  async sustituirPendiente(id, nombre, hash) {
    const { rows } = await this.pool.query(
      `UPDATE usuarios SET nombre = $2, password_hash = $3
       WHERE id = $1 AND NOT confirmado AND NOT eliminado RETURNING ${CAMPOS}`,
      [id, nombre, hash]
    );
    return rows[0] ?? null;
  }

  async adoptarPendienteConGoogle(id, nombre, sub) {
    try {
      const { rows } = await this.pool.query(
        `UPDATE usuarios SET nombre = $2, google_sub = $3, confirmado = TRUE, password_hash = NULL
         WHERE id = $1 AND NOT confirmado AND NOT eliminado AND google_sub IS NULL
         RETURNING ${CAMPOS}`,
        [id, nombre, sub]
      );
      return rows[0] ?? null;
    } catch (error) {
      if (error.code === "23505") return null;
      throw error;
    }
  }

  async buscarHashPassword(id) {
    const resultado = await this.pool.query(
      "SELECT password_hash FROM usuarios WHERE id = $1",
      [id]
    );

    return resultado.rows[0]?.password_hash ?? null;
  }
  async crearConHash(usuario, hash) {
  try {
    const resultado = await this.pool.query(
      `INSERT INTO usuarios
        (id, nombre, email, confirmado, eliminado, password_hash, rol)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${CAMPOS}`,
      [
        usuario.id,
        usuario.nombre,
        usuario.email,
        usuario.confirmado,
        usuario.eliminado,
        hash,
        usuario.rol ?? "usuario"
      ]
    );

    return resultado.rows[0];
  } catch (error) {
    if (error.code === "23505") {
      if (error.constraint === "usuarios_email_unico") {
        throw new ErrorDatos(
          "EMAIL_DUPLICADO",
          "Ya existe un usuario con ese correo."
        );
      }

      if (error.constraint === "usuarios_pkey") {
        throw new ErrorDatos(
          "ID_DUPLICADO",
          "Ya existe un usuario con ese identificador."
        );
      }
    }

    throw error;
  }
}
  
}