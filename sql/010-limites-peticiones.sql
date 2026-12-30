BEGIN;

-- Contadores compartidos entre instancias para frenar abusos (inicio de sesión,
-- registro, correos y catálogo). La clave es un SHA-256: no guarda correos ni IP.
CREATE TABLE IF NOT EXISTS limites_peticiones (
  clave_hash TEXT PRIMARY KEY,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  caduca_en TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS limites_peticiones_caducidad_idx
  ON limites_peticiones(caduca_en);

COMMIT;
