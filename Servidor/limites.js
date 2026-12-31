// Límites frente a abuso. Cada regla cuenta peticiones por ventana fija.
import { createHash } from "node:crypto";
import { isIPv6 } from "node:net";

const MINUTO = 60 * 1000;

// Los límites por IP son holgados: una clase entera puede compartir la misma.
export const REGLAS = Object.freeze({
  loginCuentaIp: { maximo: 10, ventanaMs: 15 * MINUTO },
  loginCuenta: { maximo: 50, ventanaMs: 15 * MINUTO },
  loginIp: { maximo: 100, ventanaMs: 15 * MINUTO },
  registroIp: { maximo: 30, ventanaMs: 60 * MINUTO },
  correoIp: { maximo: 30, ventanaMs: 60 * MINUTO },
  enlaceIp: { maximo: 60, ventanaMs: 60 * MINUTO },
  googleIp: { maximo: 60, ventanaMs: 15 * MINUTO },
  catalogoUsuario: { maximo: 300, ventanaMs: MINUTO },
  recomendarUsuario: { maximo: 20, ventanaMs: MINUTO },
  // Las reseñas las leen otras cuentas: evita publicar en masa.
  resenaUsuario: { maximo: 30, ventanaMs: 60 * MINUTO }
});

export class ErrorLimite extends Error {
  constructor(segundos) {
    super("Has hecho demasiados intentos. Espera un poco y vuelve a probar.");
    this.name = "ErrorLimite";
    this.codigo = "DEMASIADAS_PETICIONES";
    this.segundos = segundos;
  }
}

const hashClave = (regla, valor) =>
  createHash("sha256").update(JSON.stringify([regla, valor])).digest("hex");

// Cloud Run añade la IP real al final de X-Forwarded-For; lo anterior lo escribe
// el cliente y no es de fiar. Fuera de Cloud Run se ignora la cabecera.
export function ipCliente(peticion, trasProxy) {
  const reenviada = trasProxy
    ? String(peticion.headers["x-forwarded-for"] ?? "").split(",").at(-1).trim()
    : "";
  const ip = (reenviada || peticion.socket.remoteAddress || "desconocida")
    .replace(/^::ffff:(?=\d+\.)/i, "");
  if (!isIPv6(ip)) return ip;
  // En IPv6 un cliente suele disponer de una red /64 completa.
  const [inicio, fin] = ip.split("%")[0].toLowerCase().split("::");
  const grupos = inicio ? inicio.split(":") : [];
  if (fin !== undefined) {
    const cola = fin ? fin.split(":") : [];
    while (grupos.length + cola.length < 8) grupos.push("0");
    grupos.push(...cola);
  }
  return grupos.slice(0, 4).map(grupo => parseInt(grupo, 16).toString(16)).join(":") + "::/64";
}

class Limites {
  // Cuenta la petición antes de atenderla: así no se esquiva con peticiones simultáneas.
  async exigir(regla, valor) {
    const { maximo, ventanaMs } = REGLAS[regla];
    const { cantidad, segundos } = await this.sumar(hashClave(regla, valor), ventanaMs);
    if (cantidad > maximo) throw new ErrorLimite(Math.max(1, segundos));
  }

  olvidar(regla, valor) {
    return this.borrar(hashClave(regla, valor));
  }
}

// Versión en memoria: pruebas y arranque sin PostgreSQL.
export class LimitesMemoria extends Limites {
  constructor(reloj = () => Date.now()) {
    super();
    this.reloj = reloj;
    this.contadores = new Map();
  }

  async sumar(clave, ventanaMs) {
    const ahora = this.reloj();
    for (const [otra, contador] of this.contadores) {
      if (contador.caduca <= ahora) this.contadores.delete(otra);
    }
    const contador = this.contadores.get(clave) ?? { cantidad: 0, caduca: ahora + ventanaMs };
    contador.cantidad += 1;
    this.contadores.set(clave, contador);
    return { cantidad: contador.cantidad, segundos: Math.ceil((contador.caduca - ahora) / 1000) };
  }

  async borrar(clave) {
    this.contadores.delete(clave);
  }
}

export class LimitesPostgres extends Limites {
  constructor(pool, azar = Math.random) {
    super();
    this.pool = pool;
    this.azar = azar;
  }

  async sumar(clave, ventanaMs) {
    if (this.azar() < 0.01) {
      await this.pool.query("DELETE FROM limites_peticiones WHERE caduca_en <= clock_timestamp()");
    }
    // Una sola sentencia: el recuento es atómico entre instancias.
    const { rows: [fila] } = await this.pool.query(`
      INSERT INTO limites_peticiones AS l (clave_hash, cantidad, caduca_en)
      VALUES ($1, 1, clock_timestamp() + $2 * INTERVAL '1 millisecond')
      ON CONFLICT (clave_hash) DO UPDATE SET
        cantidad = CASE WHEN l.caduca_en <= clock_timestamp() THEN 1
          ELSE LEAST(l.cantidad, 1000000) + 1 END,
        caduca_en = CASE WHEN l.caduca_en <= clock_timestamp() THEN EXCLUDED.caduca_en
          ELSE l.caduca_en END
      RETURNING cantidad,
        CEIL(EXTRACT(EPOCH FROM caduca_en - clock_timestamp()))::int AS segundos`,
      [clave, ventanaMs]);
    return fila;
  }

  async borrar(clave) {
    await this.pool.query("DELETE FROM limites_peticiones WHERE clave_hash = $1", [clave]);
  }
}
