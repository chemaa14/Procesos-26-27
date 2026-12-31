BEGIN;

-- Una reseña por cuenta y película. El nombre del autor se lee de usuarios: no
-- se copia, y las reseñas de una cuenta eliminada dejan de mostrarse.
CREATE TABLE IF NOT EXISTS resenas (
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  pelicula_id INTEGER NOT NULL CHECK (pelicula_id > 0),
  texto TEXT NOT NULL CHECK (char_length(texto) BETWEEN 1 AND 2000),
  spoilers BOOLEAN NOT NULL DEFAULT FALSE,
  creada_en TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  editada_en TIMESTAMPTZ,
  PRIMARY KEY (usuario_id, pelicula_id)
);

CREATE INDEX IF NOT EXISTS resenas_pelicula_idx ON resenas (pelicula_id, creada_en DESC);

COMMIT;
