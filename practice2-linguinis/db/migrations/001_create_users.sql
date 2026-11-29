-- 001: tabla de usuarios.
-- Cada usuario tiene un correo único, el HASH de su contraseña (nunca la contraseña)
-- y un rol: 'user' (usuario normal) o 'admin' (puede editar y borrar cualquier plato).
CREATE TABLE users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- 1, 2, 3... lo pone PostgreSQL
  email         VARCHAR(254) NOT NULL UNIQUE,                      -- UNIQUE: no puede haber dos iguales
  password_hash CHAR(60)     NOT NULL,                             -- bcrypt siempre da 60 caracteres
  role          VARCHAR(10)  NOT NULL DEFAULT 'user'
                CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
