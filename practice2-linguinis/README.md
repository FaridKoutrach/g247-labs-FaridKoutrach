# Linguinis Pizzeria · Práctica 2 — Full-Stack Application

**Equipo:** Farid Koutrach y Jorge Nuño · Programación de Aplicaciones Web (G247), CUNEF.

**Ubicación:** carpeta `practice2-linguinis/` del repositorio [g247-labs-FaridKoutrach](https://github.com/FaridKoutrach/g247-labs-FaridKoutrach).

La carta de la pizzería Linguinis, ampliada respecto a P1:

- Los platos se guardan en **PostgreSQL**, no en un array en memoria.
- Cada plato tiene un **propietario** y para escribir hay que **iniciar sesión (JWT)**.
- La web es una aplicación **React** (Vite).

> **¿Dónde está la Práctica 1?** En este mismo repositorio. La carpeta [`../practice1-linguinis/`](../practice1-linguinis/) se ha dejado sin tocar, y la versión entregada es la del commit **`a50cfc4`** (`git checkout a50cfc4` o `git show a50cfc4`). La P2 vive en esta carpeta, `practice2-linguinis/`. La API conserva el recurso `platos` y su contrato de campos, y el cliente vanilla (`public/`) se sustituye por `client/` (React).

## Índice

1. [Arranque desde un clon limpio](#1-arranque-desde-un-clon-limpio)
2. [Credenciales de demostración](#2-credenciales-de-demostración)
3. [Estructura](#3-estructura)
4. [Recurso y reglas](#4-recurso-y-reglas)
5. [Visibilidad y permisos por rol](#5-visibilidad-y-permisos-por-rol)
6. [Contrato HTTP](#6-contrato-http)
7. [Qué cambió respecto a P1](#7-qué-cambió-respecto-a-p1)
8. [Pruebas](#8-pruebas)
9. [Componente de IA](#9-componente-de-ia)
10. [Decisiones y límites](#10-decisiones-y-límites)

## 1. Arranque desde un clon limpio

**Requisitos:** Node.js 20 o superior y PostgreSQL 14 o superior en local.

### 1.1 Base de datos

Crea una base de datos vacía. Con el usuario `postgres` que crea el instalador de PostgreSQL:

```sh
psql -U postgres -c "CREATE DATABASE linguinis;"
```

(En Windows también se puede crear desde pgAdmin: *Databases → Create → Database… → linguinis*.)

### 1.2 API (terminal 1)

```sh
cd practice2-linguinis
npm install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
#   → edita .env: DATABASE_URL con tu usuario/contraseña de PostgreSQL y un JWT_SECRET largo
npm run db:migrate            # crea las tablas (db/migrations/001_..., 002_...)
npm run db:seed               # 3 usuarios y 26 platos
npm start                     # API en http://localhost:3000
```

| Script | Qué hace |
|---|---|
| `npm run db:migrate` | Aplica en orden las migraciones que falten. Las anota en la tabla `schema_migrations`. |
| `npm run db:seed` | Vacía `users` y `platos` y carga los datos iniciales. |
| `npm run db:reset` | Borra las tablas y repite migraciones y datos. Deja la base como recién instalada. |
| `npm start` / `npm run dev` | Arranca la API (`dev` se reinicia sola al guardar). |
| `npm test` | Pruebas HTTP de caja negra del agente tester (ver §8). |

Si falta `DATABASE_URL` o `JWT_SECRET`, la API no arranca y dice qué variable falta.

### 1.3 Cliente React (terminal 2)

```sh
cd practice2-linguinis/client
npm install
npm run dev                   # web en http://localhost:5173
```

El cliente llama a `http://localhost:3000`. Si la API está en otro sitio, copia `client/.env.example` a `client/.env` y cambia `VITE_API_URL`. La API solo acepta peticiones del navegador desde `http://localhost:5173` (CORS, configurable con `CORS_ORIGINS`).

## 2. Credenciales de demostración

Son **solo para local** y las crea `npm run db:seed`:

| Rol | Correo | Contraseña | Platos iniciales |
|---|---|---|---|
| **Administrador** | `admin@linguinis.test` | `Admin1234` | 2 |
| Usuario | `farid@linguinis.test` | `Farid1234` | 12 (pizzas) |
| Usuario | `jorge@linguinis.test` | `Jorge1234` | 12 (pastas) |

Desde la web («¿No tienes cuenta? Regístrate») o con `POST /auth/register` se pueden crear más usuarios. Siempre son de rol `user`.

## 3. Estructura

```
practice2-linguinis/
├── .env.example            variables de entorno de ejemplo (el .env real no se sube)
├── db/
│   ├── migrations/         001_create_users.sql, 002_create_platos.sql
│   ├── migrate.js          aplica las migraciones pendientes
│   ├── seed.js             datos iniciales (26 platos, 3 usuarios)
│   ├── reset.js            borra y vuelve a crear todo
│   └── migration-notes.md  correspondencia P1 → PostgreSQL
├── src/
│   ├── server.js, app.js, config.js, db.js
│   ├── routes/             auth.js, platos.js           (solo asocian URL → middlewares → controlador)
│   ├── middleware/         auth.js (JWT), validate.js (Zod), errors.js, logger.js
│   ├── schemas/            platoSchemas.js, authSchemas.js   (esquemas Zod)
│   ├── controllers/        authController.js, platosController.js
│   ├── mappers/            platoMapper.js   (fila SQL ⇄ contrato HTTP)
│   └── models/             platosModel.js, usersModel.js, index.js   (SQL, db inyectable)
├── client/                 aplicación React (Vite)
│   └── src/
│       ├── api.js                  todas las peticiones (token + 401)
│       ├── auth/AuthContext.jsx    sesión: login, logout, recuperar al recargar
│       ├── hooks/                  useFetch.js, useDebounce.js
│       ├── components/             Layout, ProtectedRoute, PlatoCard, Pagination, ConfirmDialog, Estados
│       ├── pages/                  PlatosPage, PlatoDetailPage, PlatoFormPage, LoginPage, NotFoundPage
│       └── styles.css              un único archivo CSS
├── AI/                     agents.md, review-log.md, pruebas y propuestas de los agentes
└── .claude/                definiciones de los agentes (tester y UX/UI) y skill de pruebas
```

Camino de una petición de escritura:

```
PATCH /platos/:id
  → requireAuth   ¿quién eres?            sin token válido → 401
  → validate(…)   ¿los datos son válidos? Zod              → 400 { errors: [{ field, message }] }
  → controlador   ¿existe? ¿es tuyo?                       → 404 / 403
  → modelo        UPDATE … WHERE id = $1   (SQL parametrizado)
  → mapper        fila → { nombre, precio, … }             → 200
```

## 4. Recurso y reglas

Un **plato** tiene estos campos en el contrato HTTP (los mismos nombres que en P1, más los nuevos):

| Campo | Tipo | Reglas | Lo envía el cliente |
|---|---|---|---|
| `id` | texto (UUID) | Lo genera PostgreSQL. | No (si llega, se ignora) |
| `nombre` | texto | 1–80 caracteres; se quitan los espacios de los extremos. | Sí, obligatorio |
| `precio` | número | De 0,01 a 100, con dos decimales como máximo. | Sí, obligatorio |
| `disponible` | booleano | `true` o `false`. | Sí, obligatorio |
| `categoria` | texto | `"pizza"` o `"pasta"`. | Sí, obligatorio |
| `imagen` | texto o `null` | **Nuevo.** Ruta `/images/xxx.(jpg\|png\|webp\|svg)` o URL `https://…`, hasta 300 caracteres. `null` = sin foto propia (el cliente muestra la ilustración genérica de su categoría). | Opcional (si no llega en POST/PUT, se guarda `null`) |
| `propietario` | `{ id, email }` | **Nuevo.** Quien creó el plato. Sale **del token**, nunca del cuerpo. | No (si llega, se ignora) |
| `creadoEn`, `actualizadoEn` | fecha ISO | **Nuevos.** Los pone la base de datos. | No |

Cualquier otro campo del cuerpo se **descarta** sin error (Zod elimina las claves desconocidas).

Un **usuario** tiene `id`, `email` (único, guardado en minúsculas), `password_hash` (bcrypt, coste 10), `role` (`user` o `admin`) y `created_at`. La contraseña debe tener entre 8 caracteres y 72 bytes (el límite de bcrypt).

## 5. Visibilidad y permisos por rol

**Las lecturas son públicas.** Es la carta de un restaurante: cualquiera, con o sin sesión, puede ver todos los platos, incluidos los agotados (salen marcados). El listado, su `total` y `/platos/stats` aplican siempre **el mismo alcance**: los mismos filtros sobre el mismo conjunto. El filtro `mios=true` reduce ese alcance a los platos del usuario autenticado.

| Acción | Anónimo | `user` | `admin` |
|---|---|---|---|
| Ver el listado, el detalle y las estadísticas | ✅ todos los platos | ✅ todos los platos | ✅ todos los platos |
| `?mios=true` (solo mis platos) | ❌ 401 | ✅ los suyos | ✅ los suyos |
| Crear un plato | ❌ 401 | ✅ queda como propietario | ✅ queda como propietario |
| Editar o borrar **su** plato | ❌ 401 | ✅ | ✅ |
| Editar o borrar el plato **de otro** | ❌ 401 | ❌ **403** | ✅ |

Orden de comprobación en una escritura: **401** (sin token válido) → **400** (cuerpo inválido) → **404** (el plato no existe) → **403** (no es tuyo) → éxito.

## 6. Contrato HTTP

URL base: `http://localhost:3000`. Todas las respuestas tienen cuerpo JSON, salvo el `204`.

- Para enviar datos (POST, PUT, PATCH) se exige `Content-Type: application/json`; si no, **415**. Un cuerpo de más de **16 KB** recibe **413**.
- Las rutas protegidas exigen la cabecera `Authorization: Bearer <token>`.

### 6.1 Autenticación

| Método y ruta | Cuerpo | Éxito | Errores |
|---|---|---|---|
| `POST /auth/register` | `{ "email", "password" }` | **201** `{ "id": 4, "email": "ana@test.com" }` | **400** campos inválidos · **409** el correo ya existe |
| `POST /auth/login` | `{ "email", "password" }` | **200** `{ "token": "eyJ…", "user": { "id", "email", "role" } }` | **400** faltan campos · **401** correo o contraseña incorrectos (mismo mensaje en los dos casos) |
| `GET /auth/me` | — (con token) | **200** `{ "id", "email", "role" }` | **401** |

El token es un JWT firmado con `JWT_SECRET`, con contenido `{ sub: <id del usuario>, role }`, que caduca en 1 hora (`JWT_EXPIRES_IN`). No hay renovación: al caducar, el cliente vuelve al login.

### 6.2 Platos

| Método y ruta | Auth | Cuerpo | Éxito | Errores |
|---|---|---|---|---|
| `GET /platos` | No (sí para `mios=true`) | — | **200** `{ page, limit, total, items }` | 400 consulta inválida · 401 `mios=true` sin sesión o token inválido |
| `GET /platos/stats` | No (sí para `mios=true`) | — | **200** estadísticas | 400 · 401 |
| `GET /platos/:id` | No | — | **200** plato | 404 |
| `POST /platos` | **Sí** | completo | **201** plato + cabecera `Location: /platos/<id>` | 401 · 400 · 415 · 413 |
| `PUT /platos/:id` | **Sí** | completo (sustituye) | **200** plato | 401 · 400 · 404 · 403 |
| `PATCH /platos/:id` | **Sí** | parcial (≥ 1 campo) | **200** plato | 401 · 400 · 404 · 403 |
| `DELETE /platos/:id` | **Sí** | — | **204** sin cuerpo | 401 · 404 · 403 |
| `GET /` | No | — | **200** `{ mensaje, rutas }`: recuerda que la web está en el puerto 5173 | — |
| Cualquier otra ruta | — | — | — | **404** `{ "error": "Ruta no encontrada." }` |

**Completo** (POST y PUT): `nombre`, `precio`, `disponible` y `categoria` son obligatorios; `imagen` es opcional. **Parcial** (PATCH): todos los campos son opcionales, pero debe llegar al menos uno. Un `:id` que no es un UUID válido responde **404**, igual que uno que no existe.

### 6.3 Consulta de `GET /platos`

| Parámetro | Valores | Por defecto |
|---|---|---|
| `search` | Texto de hasta 80 caracteres. Busca dentro del nombre sin distinguir mayúsculas (`ILIKE`). | — |
| `categoria` | `pizza` · `pasta` | todas |
| `disponible` | `true` · `false` | todos |
| `mios` | `true` (necesita sesión: sin ella, 401) · `false` (no la necesita) | `false` |
| `sort` | `nombre` · `precio` · `creadoEn` (lista blanca) | `nombre` |
| `order` | `asc` · `desc` | `asc` |
| `page` | entero ≥ 1 | `1` |
| `limit` | entero de 1 a 100 | `12` |

- Los filtros se combinan con *Y*.
- **Los platos con foto (`imagen` no nula) van siempre primero**; el orden pedido (`sort`, `order`) se aplica dentro de cada grupo. A igualdad de valor, se desempata por `id`, así que una página siempre tiene los mismos platos.
- `total` es el número de platos que cumplen los filtros **antes de paginar**: con él el cliente calcula el número de páginas. Una página más allá del final devuelve `items: []` con el `total` correcto.
- Un parámetro **desconocido** (`?color=rojo`) o un valor no permitido devuelve **400** con un error por parámetro. Es la misma política que en P1.
- `GET /platos/stats` acepta `search`, `categoria`, `disponible` y `mios`, con las mismas reglas. `sort`, `order`, `page` y `limit` no tienen sentido en un agregado y responden 400 como parámetros desconocidos.

### 6.4 Formatos de respuesta

**Plato:**
```json
{
  "id": "9aac0076-f23e-4582-93c2-95c6b079232f",
  "nombre": "Pizza Margherita",
  "precio": 9.9,
  "disponible": true,
  "categoria": "pizza",
  "imagen": "/images/margherita.jpg",
  "propietario": { "id": 2, "email": "farid@linguinis.test" },
  "creadoEn": "2026-11-28T14:05:48.606Z",
  "actualizadoEn": "2026-11-28T14:05:48.606Z"
}
```

**Listado** (`GET /platos?categoria=pasta&sort=precio&limit=2&page=1`):
```json
{ "page": 1, "limit": 2, "total": 13, "items": [ { "nombre": "Pasta Carbonara", "precio": 8.9, "imagen": "/images/carbonara.png", "…": "…" }, { "…": "…" } ] }
```

**Estadísticas** (`GET /platos/stats?categoria=pizza`): calculadas por PostgreSQL en una sola consulta agregada (`COUNT … FILTER`, `AVG`, `MIN`, `MAX`).
```json
{ "total": 13, "disponibles": 11, "precioMedio": 10.92, "precioMin": 7.5, "precioMax": 14.5, "porCategoria": { "pizza": 13, "pasta": 0 } }
```

**Errores:**
- **400**: lista de incidencias por campo:
  ```json
  { "errors": [ { "field": "precio", "message": "El precio debe ser un número entre 0,01 y 100, con hasta dos decimales." },
                { "field": "categoria", "message": "Selecciona pizza o pasta." } ] }
  ```
  Un cuerpo que no es JSON válido, que no es un objeto (`[1,2]`, `null`) o un PATCH vacío dan un error con `field: "body"` (en el PATCH vacío: `"Envía al menos un campo editable."`).
- **Resto de errores** (401, 403, 404, 409, 413, 415, 500): `{ "error": "mensaje" }`. Un 500 nunca enseña detalles internos (SQL, rutas, trazas).

### 6.5 Ejemplos con curl

```sh
# Login y guardar el token
curl -s -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" \
     -d '{"email":"farid@linguinis.test","password":"Farid1234"}'

# Crear un plato (con el token que devolvió el login)
curl -i -X POST http://localhost:3000/platos -H "Content-Type: application/json" \
     -H "Authorization: Bearer <token>" \
     -d '{"nombre":"Pizza Burrata","precio":13.5,"disponible":true,"categoria":"pizza","imagen":"/images/napolitana.webp"}'

# Sin token → 401
curl -i -X DELETE http://localhost:3000/platos/<id>

# Búsqueda paginada
curl -s "http://localhost:3000/platos?search=pasta&disponible=true&sort=precio&order=desc&page=1&limit=5"
```

## 7. Qué cambió respecto a P1

### 7.1 Cambios de contrato

| Aspecto | P1 | P2 |
|---|---|---|
| Respuesta de `GET /platos` | Un array `[ {…}, {…} ]` | Un objeto **`{ page, limit, total, items }`** |
| Paginación | `limit` (1–100, por defecto 100) y `offset` | **`page`** (≥ 1, por defecto 1) y `limit` (1–100, por defecto 12). `offset` ya no existe y se rechaza con 400 |
| Ordenación | `sort=nombre\|precio` | Además `sort=creadoEn`. Los platos con foto van siempre primero y el orden se aplica dentro de cada grupo |
| Filtros | `search`, `categoria`, `disponible` | Además `mios=true` (requiere sesión) |
| `/platos/stats` | Siempre sobre **toda** la colección | Acepta los **mismos filtros** que el listado (mismo alcance). Añade `precioMin` y `precioMax` |
| Escrituras (POST, PUT, PATCH, DELETE) | Abiertas a cualquiera | **Requieren `Authorization: Bearer`**: 401 sin token, 403 si el plato no es tuyo |
| Campos del plato | `id, nombre, precio, disponible, categoria` | Además **`imagen`**, `propietario`, `creadoEn`, `actualizadoEn` |
| Rutas nuevas | — | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Parámetros de consulta en rutas que no son el listado | 400 | Se ignoran |
| Persistencia | Array en memoria: se perdía al reiniciar | PostgreSQL: los datos se conservan |
| Web | `GET /` servía `public/index.html` | La API ya no sirve HTML: `GET /` responde un JSON que indica que la web es `client/` (Vite, puerto 5173) |

Se mantienen los nombres de campo, las reglas de validación, el formato de errores `{ errors: [{ field, message }] }` y `{ error }`, los códigos 201 + `Location`, 204, 404, 413 y 415, y el límite de 16 KB del cuerpo.

### 7.2 Cambios por dentro

- **Datos:** `src/data/store.js` → `src/db.js` (Pool de `pg`) y `src/models/` (SQL parametrizado, base de datos inyectable con `createPlatosModel(db)`).
- **Lógica:** `src/services/platosService.js` desaparece. Filtrar, ordenar, paginar y calcular las estadísticas lo hace PostgreSQL (`WHERE`, `ORDER BY`, `LIMIT/OFFSET`, `COUNT/AVG`).
- **Validación:** los validadores escritos a mano se sustituyen por esquemas **Zod** y un middleware reutilizable `validate(esquema)`. Hay validación completa (POST/PUT) y parcial (PATCH, `.partial()`).
- **Mapper:** la tabla usa columnas en inglés (`name`, `price`, `is_available`…) y `platoMapper.js` mantiene los nombres del contrato HTTP.
- **Seguridad:**
  - bcrypt (coste 10) y JWT;
  - el propietario sale del token (`req.user.sub`);
  - comprobación de propietario o admin en el controlador;
  - CORS con lista blanca;
  - secretos en `.env`.

El detalle campo a campo está en [`db/migration-notes.md`](db/migration-notes.md).

### 7.3 Comentarios del profesor sobre P1 que se han corregido

| Comentario | Solución en P2 |
|---|---|
| Al renombrar «Pizza Mozzarella» la foto cambiaba a la genérica: la foto se buscaba por el nombre. | La foto es un **campo del plato** (`imagen` / `image_url`). El formulario permite elegirla y cambiar el nombre no la toca. |
| El filtro en tiempo real hacía parpadear la lista. | `useDebounce` (busca 350 ms después de dejar de escribir) y `useFetch` **conserva los datos** mientras carga («Actualizando…») en lugar de vaciar la lista. |
| `confirm()` nativo para borrar. | Componente `ConfirmDialog` con `<dialog>`: estilo propio, Esc para cerrar y foco inicial en «Cancelar». |
| Los enlaces externos se abrían en la misma pestaña. | El enlace externo lleva `target="_blank" rel="noopener noreferrer"` y avisa con texto oculto «se abre en una pestaña nueva». Los enlaces internos usan `<Link>` y se abren en la misma pestaña. |
| `/stats` no seguía los filtros de la lista. | Las estadísticas usan **el mismo `WHERE`** que el listado: mismo alcance. |
| Persistencia en memoria. | PostgreSQL. |

## 8. Pruebas

Pruebas HTTP de **caja negra** escritas por el agente tester a partir de este README:

```sh
npm run db:reset     # deja la base con los datos iniciales (lo necesitan las pruebas)
npm start            # en otra terminal
npm test             # node AI/blackbox.cjs
```

Usan las credenciales de demostración de §2 y comprueban por roles:

- anónimo → 401;
- usuario sobre lo suyo → 2xx;
- usuario sobre lo ajeno → 403;
- admin sobre lo ajeno → 2xx.

También comprueban la validación (400 por campo), el registro (201/409), el login (200/401), la paginación con `total` y el alcance de `/stats`. Solo borran los platos y no tocan los usuarios que no han creado. La salida real está en `AI/blackbox-results.txt`.

El cliente se comprobó con un navegador real (Chromium, a 1280 px y 390 px). El recorrido completo:

- login con error y correcto;
- ruta protegida que redirige al login;
- errores de Zod junto a cada campo;
- crear, renombrar (la foto se mantiene) y borrar con el diálogo;
- recargar sin perder la sesión;
- token falso que lleva al login;
- página 404.

## 9. Componente de IA

- [`AI/agents.md`](AI/agents.md): los agentes de P2 (tester de caja negra y UX/UI). Para cada uno: encargo, contrato o entrada que recibió, comprobaciones y límites.
- [`AI/review-log.md`](AI/review-log.md): continúa el registro de P1. Recoge qué se pidió, qué se comprobó y qué se aceptó, corrigió o descartó, y la reflexión sobre el tiempo ahorrado.
- Definiciones reutilizables:
  - [`.claude/agents/api-tester.md`](.claude/agents/api-tester.md) y [`.claude/agents/ux-ui.md`](.claude/agents/ux-ui.md);
  - la skill [`.claude/skills/api-test-conventions/SKILL.md`](.claude/skills/api-test-conventions/SKILL.md).

## 10. Decisiones y límites

- **Token en `localStorage`.** Así la sesión sobrevive a recargar la página, como pide el enunciado. El riesgo (lo vimos en la semana 8) es que un script inyectado (XSS) podría leerlo. Lo mitigamos así:
  - React escapa todo el texto que pinta y no usamos `dangerouslySetInnerHTML`;
  - el token caduca en 1 hora;
  - el payload solo lleva `sub` y `role`.

  Una cookie `HttpOnly` sería más segura, pero obliga a usar CORS con credenciales y a protegerse de CSRF. Queda fuera del alcance.
- **Lecturas públicas.** Es una carta: no tiene sentido esconderla. Solo «mis platos» necesita sesión.
- **`imagen` sin subida de archivos.** La subida de archivos queda fuera del alcance. Se elige una de las fotos de `client/public/images` o se pone una URL `https`.
- **Ids UUID para los platos y enteros para los usuarios.** Los platos mantienen el formato de id de P1, así que el contrato no cambia. Los usuarios usan un id entero, como en los laboratorios (`req.user.sub`).
- **Fuera de alcance**, como indica el enunciado: despliegue, Docker, CI/CD, OAuth, renovación de tokens, recuperación de contraseña, subida de archivos y un segundo recurso.
