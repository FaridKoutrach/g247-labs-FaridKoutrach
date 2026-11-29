# Notas de migración: de P1 (array en memoria) a P2 (PostgreSQL)

## 1. Correspondencia de campos

| Contrato HTTP (P1 y P2) | P1 (array en `store.js`) | P2 (tabla `platos`) | Cambio |
|---|---|---|---|
| `id` | texto UUID (`randomUUID()`) | `id UUID DEFAULT gen_random_uuid()` | Mismo tipo y formato. Ahora lo genera PostgreSQL. |
| `nombre` | `string` (1–80, recortado) | `name VARCHAR(80)` + `CHECK (length(trim(name)) >= 1)` | Cambia el nombre de la columna. El mapper mantiene `nombre` en la API. |
| `precio` | `number` de JavaScript | `price NUMERIC(5,2)` + `CHECK (0.01–100)` | Cambio de tipo: decimal exacto y no coma flotante (sin `9.2999999`). `pg` lo devuelve como texto (`"9.90"`) y el mapper lo convierte a número. |
| `disponible` | `boolean` | `is_available BOOLEAN DEFAULT true` | Cambia el nombre. |
| `categoria` | `'pizza'` o `'pasta'` | `category VARCHAR(10)` + `CHECK (category IN ('pizza','pasta'))` | Cambia el nombre. La regla también la comprueba la base de datos. |
| `imagen` *(nuevo)* | no existía: la foto se deducía del **nombre** en `public/app.js` | `image_url VARCHAR(300)`, admite `NULL` | **Campo nuevo.** Arregla el fallo de la foto (abajo). |
| `propietario` *(nuevo)* | no existía: no había usuarios | `owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE` | **Campo nuevo**, clave foránea. La API lo devuelve como `propietario: { id, email }`. |
| `creadoEn`, `actualizadoEn` *(nuevos)* | no existían | `created_at`, `updated_at TIMESTAMPTZ DEFAULT now()` | Nuevos. `creadoEn` también sirve para ordenar. |

Tabla nueva `users`: `id` (identity), `email` (único), `password_hash` (bcrypt, 60 caracteres), `role` (`'user'` o `'admin'`, con `CHECK`) y `created_at`.

### El fallo de la foto (comentario del profesor en P1)

En P1 la foto se elegía en el cliente con `fotos[plato.nombre.toLowerCase()]`. Al renombrar «Pizza Mozzarella» a «Pizza Mozarela» la clave ya no existía y salía la imagen genérica. Ahora la ruta de la foto se guarda **en el propio plato** (`image_url`). Cambiar el nombre no toca la foto. Si un plato no tiene foto propia (`NULL`), el cliente muestra la genérica de su categoría.

## 2. Tratamiento de los datos existentes

Los datos de P1 no estaban guardados en ningún sitio: vivían en memoria y se perdían al apagar el servidor. No hay nada que copiar.

- Los 6 platos de ejemplo de P1 se han pasado a `db/seed.js` con el mismo nombre, precio, disponibilidad y categoría. Ahora llevan también su foto (`image_url`) y un dueño.
- Se han añadido 20 platos más, hasta 26, repartidos entre 3 usuarios: `farid` (12), `jorge` (12) y `admin` (2).
- Los ids cambian en cada `db:seed`, igual que en P1 cambiaban en cada arranque. Ningún cliente debe guardar ids fijos.

## 3. Capas modificadas

| Capa | P1 | P2 |
|---|---|---|
| Datos | `src/data/store.js` (array) | **Eliminado**, sustituido por `src/db.js` (Pool de `pg`) y `src/models/` (SQL parametrizado, db inyectable) |
| Lógica | `src/services/platosService.js` filtraba, ordenaba, paginaba y calculaba `/stats` en JavaScript | **Eliminado**: ahora lo hace PostgreSQL (`WHERE`, `ORDER BY`, `LIMIT/OFFSET`, `COUNT/AVG ... FILTER`) dentro del modelo |
| Validación | `src/validators/*.js` hechos a mano | `src/schemas/*.js` con **Zod** + middleware reutilizable `src/middleware/validate.js` |
| Traducción | no hacía falta | `src/mappers/platoMapper.js`: fila SQL ⇄ contrato HTTP |
| Seguridad | ninguna | `src/middleware/auth.js` (JWT), `/auth/register` y `/auth/login` (bcrypt), comprobación de dueño/admin en el controlador, CORS |
| Controlador | síncrono | `async` con `try/catch` y `next(err)`. Decide 401/403/404 |
| Cliente | `public/` (HTML + JS vanilla) | `client/` (React + Vite). La carpeta `public/` desaparece de la API |
| Configuración | ninguna | `.env` con `DATABASE_URL` y `JWT_SECRET` (`.env.example` de ejemplo) |
