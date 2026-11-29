# Informe del agente api-tester (Linguinis · P2)

## Ejecución del 28/11/2026, 15:18 (hora de Madrid)

### Qué se pidió
Comprobar por HTTP (caja negra) que la API de la Práctica 2 cumple el contrato del README, incluidos los permisos por rol (anónimo, `user`, `admin`). La API estaba arrancada en `http://localhost:3000` y la base de datos recién reseteada con los datos iniciales. Había que escribir `AI/blackbox.cjs` según la skill `api-test-conventions`, ejecutarlo con `npm test`, guardar la salida real en `AI/blackbox-results.txt` y terminar con este informe.

Del README solo se leyeron §2, §4, §5, §6 y §8. No se abrió nada de `src/`, `db/`, `client/` ni `node_modules/`, y no se consultó PostgreSQL directamente.

### Qué cubre `AI/blackbox.cjs` (17 grupos)
| # | Grupo | Qué comprueba |
|---|---|---|
| 1 | Registro | 201 solo `{id, email}` (sin hash), correo guardado en minúsculas, 409 por duplicado (aunque cambien las mayúsculas), 400 por correo inválido, contraseña de menos de 8 caracteres o de más de 72 bytes y cuerpo vacío |
| 2 | Rol ignorado | Registro con `role: "admin"` → al hacer login el rol es `user`, y con ese token un plato ajeno da 403 |
| 3 | Login y `/auth/me` | 200 con `token` y `user {id, email, role}`; el JWT lleva `{sub, role}`; contraseña mala y correo inexistente dan 401 con el **mismo** mensaje; 400 si falta un campo; `/auth/me` 200 con token, 401 sin token o con token basura |
| 4 | Lecturas públicas | Listado `{page, limit, total, items}` con `page=1` y `limit=12` por defecto, forma de cada plato, detalle 200, 404 por UUID inexistente y por id que no es un UUID, ruta desconocida 404 `{"error":"Ruta no encontrada."}` |
| 5 | 401 en escrituras | POST, PUT, PATCH y DELETE sin token, con token basura y con un JWT `role: admin` firmado con otro secreto → 401; un cuerpo inválido sin token también es 401; el plato no cambia |
| 6 | Crear | 201 + `Location: /platos/<id>`; el `id` y el `propietario` del cuerpo se ignoran; el propietario sale del token; se recortan los espacios del nombre; `imagen` queda `null`; los campos desconocidos se descartan |
| 7 | Usuario sobre lo suyo | PUT 200 (sustituye: sin `imagen` queda `null`), PATCH 200 (no toca el resto), DELETE 204 sin cuerpo y después 404 |
| 8 | Usuario sobre lo ajeno | PUT, PATCH y DELETE → 403, y el plato queda igual |
| 9 | Admin sobre lo ajeno | PUT 200, PATCH 200, DELETE 204; editar no cambia el propietario aunque el cuerpo lo intente |
| 10 | Orden 401 → 400 → 404 → 403 | Cuerpo inválido sobre un plato inexistente → 400; válido sobre uno inexistente → 404; cuerpo inválido sobre un plato ajeno → 400 (antes que 403) |
| 11 | Validación de POST | 400 por campo: obligatorios, `precio` 0 / 100,01 / 3 decimales / texto, `categoria` fuera de la lista, `disponible: "true"` (texto), nombre vacío o de 81 caracteres, `imagen` con otro protocolo, otra extensión o más de 300 caracteres; dos errores a la vez dan dos campos; los límites 0,01 y 100 y un nombre de 80 caracteres sí se aceptan |
| 12 | PUT frente a PATCH | PUT incompleto → 400 con los campos que faltan; PATCH vacío → 400; PATCH con solo el nombre conserva la foto y el precio |
| 13 | Paginación | `page` 0, `abc`, 1.5 y `limit` 0 y 101 → 400; `limit=100` válido; `total` igual en todas las páginas; páginas 1 y 2 de 5 = página 1 de 10 (orden estable); página lejana → `items: []` con el `total` correcto |
| 14 | Filtros y orden | Búsqueda sin distinguir mayúsculas, filtros combinados con Y, `categoria` y `disponible`, `sort=precio&order=desc`, `sort=creadoEn&order=asc`; 400 para `sort`, `order`, `categoria`, `disponible` y `search` no permitidos, para `?color=rojo` y un error por cada parámetro mal |
| 15 | `mios=true` | 401 sin sesión y con token basura; 400 con `mios=quiza`; con sesión solo salen platos propios; un usuario nuevo tiene `total: 0` y después de crear uno, `total: 1` |
| 16 | `/platos/stats` | Forma; mismo `total` que el listado con los mismos filtros (sin filtros, `categoria`, `categoria`+`disponible`, `search`, `mios=true`); `porCategoria` suma el total; valores exactos sobre dos platos propios (total 2, disponibles 1, min 3,1, max 4,2, media 3,65); 401 con `mios=true` sin sesión; 400 con valor o parámetro desconocido |
| 17 | Cuerpos mal formados | JSON roto → 400 con `field: "body"`; `Content-Type: text/plain` en POST y PATCH → 415; cuerpo de más de 16 KB → 413 |

En cada respuesta se comprueba el código, `Content-Type: application/json` (salvo el 204), `Location` cuando toca y el cuerpo. Los 400 se comprueban por la lista de `field`, no por el texto. El resto de errores, por `{error}` sin `stack`.

### Ejecuciones de `npm test`
| Ejecución | Resultado | Grupos | Respuestas comprobadas | `leftoverOwnedIds` |
|---|---|---|---|---|
| 1 (versión final) | **17 PASS / 0 FAIL** | 17 | 149 | `[]` |

La salida real de esa ejecución está en `AI/blackbox-results.txt`. Después de la ejecución, `GET /platos?search=<prefijo>` devuelve `total: 0` y el listado general vuelve a tener `total: 26`, igual que antes de empezar.

### Fallos encontrados
Ninguno. La API cumple todo lo que se comprobó del contrato.

### Puntos del README que pueden entenderse de dos maneras (no se comprueban como error)
- **`mios=false` sin sesión.** §6.3 dice «`true` · `false` (necesita sesión)», pero §5 y §6.2 solo piden 401 para `mios=true`. Observado: `GET /platos?mios=false` sin token → **200**, que es lo más razonable porque `false` es el valor por defecto. Convendría dejarlo escrito en el README.
- **Límite de 16 KB.** §6.2 dice que POST puede dar 413, pero el tamaño de 16 KB no aparece en las secciones leídas (viene del encargo del agente). Se probó con 17 KB → 413.
- **Mensaje del PATCH vacío.** §6.4 da el texto («Envía al menos un campo editable.») pero no el `field`. La prueba solo exige el 400 con una lista `errors`.
- **Parámetros de orden en `/platos/stats`.** §6.3 dice que stats acepta `search`, `categoria`, `disponible` y `mios`. No se probó qué pasa con `sort`, `page` o `limit` en stats; solo `?color=rojo` (400).

### Datos que quedan en la base
- Platos: ninguno (todos los creados se borraron con el token de admin en `finally`).
- Usuarios: quedan 3 usuarios de prueba con correos `bb-<uuid>-reg@test.local`, `bb-<uuid>-rol@test.local` y `bb-<uuid>-mios@test.local` (uuid `b1573901-3766-4ae9-8c49-23022b6326d6`). La API no permite borrarlos. Desaparecen con el siguiente `npm run db:reset`.

### Lo que no se puede comprobar desde fuera
- La interfaz React (eso se probó aparte con un navegador, según §8).
- La arquitectura interna (capas, consultas parametrizadas, coste de bcrypt, cómo se calculan las estadísticas en SQL).
- Los errores 500 forzados y que no enseñen detalles internos.
- La concurrencia (dos ediciones a la vez sobre el mismo plato).
- La caducidad real del token a la hora (habría que esperar o cambiar `JWT_EXPIRES_IN`). Sí se comprobó que se rechaza un token firmado con otro secreto.
