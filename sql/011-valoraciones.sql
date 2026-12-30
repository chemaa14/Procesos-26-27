BEGIN;

-- Una puntuación de 1 a 10 por cuenta y película. Solo se guarda el
-- identificador de TMDB, como en peliculas_recientes.
CREATE TABLE IF NOT EXISTS valoraciones (
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  pelicula_id INTEGER NOT NULL CHECK (pelicula_id > 0),
  puntuacion SMALLINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 10),
  actualizada_en TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (usuario_id, pelicula_id)
);

COMMIT;
