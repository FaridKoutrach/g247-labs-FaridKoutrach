-- 002: tabla de platos (el recurso de P1, ahora en PostgreSQL).
-- Los nombres de columna van en inglés; el mapper (src/mappers/platoMapper.js)
-- los traduce a los nombres del contrato HTTP de P1 (nombre, precio, disponible...).
CREATE TABLE platos (
  id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(), -- igual que en P1: un UUID
  name         VARCHAR(80)   NOT NULL CHECK (length(trim(name)) >= 1),
  price        NUMERIC(5, 2) NOT NULL CHECK (price >= 0.01 AND price <= 100), -- exacto, sin 9.2999999
  is_available BOOLEAN       NOT NULL DEFAULT true,
  category     VARCHAR(10)   NOT NULL CHECK (category IN ('pizza', 'pasta')),
  image_url    VARCHAR(300),                                         -- NUEVO: la foto va con el plato
  owner_id     INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- clave foránea al dueño
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- Índices: aceleran las consultas más habituales (platos de un dueño, filtro por categoría).
CREATE INDEX platos_owner_id_idx ON platos (owner_id);
CREATE INDEX platos_category_idx ON platos (category);
