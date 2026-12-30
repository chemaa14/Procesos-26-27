BEGIN;

-- Listas de películas privadas de cada cuenta. nombre_clave es el nombre en
-- minúsculas: evita dos listas que solo se distingan por las mayúsculas.
CREATE TABLE IF NOT EXISTS listas (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL CHECK (char_length(nombre) BETWEEN 1 AND 60),
  nombre_clave TEXT NOT NULL,
  creada_en TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (usuario_id, nombre_clave)
);

CREATE TABLE IF NOT EXISTS listas_peliculas (
  lista_id TEXT NOT NULL REFERENCES listas(id) ON DELETE CASCADE,
  pelicula_id INTEGER NOT NULL CHECK (pelicula_id > 0),
  anadida_en TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (lista_id, pelicula_id)
);

-- «Películas vistas»: la tienen todas las cuentas sin crearla, así que no
-- ocupa una fila en listas ni se puede renombrar o borrar.
CREATE TABLE IF NOT EXISTS peliculas_vistas (
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  pelicula_id INTEGER NOT NULL CHECK (pelicula_id > 0),
  anadida_en TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (usuario_id, pelicula_id)
);

-- Las tres últimas ya guardadas también son vistas. Solo la primera vez: repetir
-- la migración no recupera las que el usuario haya quitado después.
INSERT INTO peliculas_vistas (usuario_id, pelicula_id, anadida_en)
SELECT usuario_id, pelicula_id, clock_timestamp() - posicion * INTERVAL '1 second'
FROM peliculas_recientes
WHERE NOT EXISTS (SELECT 1 FROM peliculas_vistas);

COMMIT;
