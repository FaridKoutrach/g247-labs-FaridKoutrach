# Revisión de las aportaciones de IA · Práctica 2

Este registro continúa el de la Práctica 1, que se conserva sin cambios en [`../practice1-linguinis/AI/review-log.md`](../../practice1-linguinis/AI/review-log.md). Allí están las aportaciones de Codex y de Claude en P1, el tester `api-tester` (11/11 grupos, 163 respuestas) y la revisión personal de cada integrante. Aquí se registra solo lo nuevo de P2: qué se pidió, qué se comprobó, qué se aceptó, corrigió o descartó y por qué.

## Herramientas de IA utilizadas en P2

| Herramienta | Para qué se usó |
| --- | --- |
| **Claude** (sesión de claude.ai con acceso a la carpeta del repositorio) | 28-11: implementación de la P2 por partes, con una explicación de cada parte comparada con P1: base de datos y migraciones, API con JWT y Zod, cliente React y README. Lanzó los dos agentes como subagentes. |
| **Agente `api-tester`** | 28-11: pruebas HTTP de caja negra de la P2, por roles. |
| **Agente `ux-ui`** | 28-11: propuesta JSX de la vista de detalle. |

## Registro de aportaciones

| Fecha | Quién | Qué se pidió | Qué devolvió | Decisión y motivo |
| --- | --- | --- | --- | --- |
| 28-11 | Claude | Construir la P2 sobre P1 sin hacer commits y explicando cada parte frente a P1. Tener en cuenta los comentarios del profesor sobre P1, sobre todo el de la foto que cambiaba al renombrar. | Carpeta nueva `practice2-linguinis/`: migraciones SQL, seed, modelos con la db inyectada, auth JWT/bcrypt, Zod con `validate`, mapper, cliente React y README. | **Aceptado con revisión.** Se eligió una carpeta nueva en lugar de modificar `practice1-linguinis/`, para que P1 quede intacta y se pueda comparar. Además está en el commit `a50cfc4`. Se siguen las convenciones de las diapositivas de las semanas 6 y 8: `req.user.sub`, `validate(schema)`, 401 frente a 403, `toInt`/paginación y CORS con lista blanca. |
| 28-11 | Claude | Arreglar el fallo de la foto: al renombrar «Pizza Mozzarella» salía la genérica. | Diagnóstico: en P1 la foto se buscaba por el nombre (`fotos[plato.nombre.toLowerCase()]`). Solución: un campo `imagen` (`image_url`) guardado con el plato y un selector de foto en el formulario. | **Aceptado.** Comprobado por la API y en el navegador: tras renombrar a «Pizza Mozarela», la foto sigue siendo `/images/margherita.jpg`. |
| 28-11 | Claude | Resto de comentarios del profesor: filtro que parpadeaba, `confirm()` nativo, enlaces externos y alcance de `/stats`. | `useDebounce` junto con un `useFetch` que no vacía los datos mientras carga; `ConfirmDialog` con `<dialog>`; `target="_blank" rel="noopener noreferrer"` solo en el enlace externo; `/stats` con el mismo `WHERE` que el listado. | **Aceptado.** Comprobado en el navegador: al buscar «pasta», la lista y las estadísticas dicen 8; Esc cierra el diálogo. |
| 28-11 | Claude | Comprobar la API antes de pasársela al tester. | 25 peticiones con `curl`, una por cada código del contrato. | **Aceptado.** Revisando una de ellas se vio que un cuerpo `[1,2]` devolvía el mensaje de Zod en inglés («Invalid input: expected object, received array»). **Corregido:** mensaje propio `"El cuerpo debe ser un objeto JSON."` en los esquemas. |
| 28-11 | Agente `api-tester` | Ver el encargo completo en [`agents.md`](agents.md#1-tester-de-caja-negra-api-tester). | `AI/blackbox.cjs` (576 líneas, 17 grupos) y una ejecución: **17/17 grupos, 149 respuestas, 0 fallos, `leftoverOwnedIds: []`**. También 4 puntos ambiguos del README. | **Aceptado.** Revisamos lo siguiente:<br>• Solo hace `require` de `node:assert/strict` y `node:crypto`: no importa la app.<br>• Solo escribió en `AI/`.<br>• Prueba los 3 roles y el 403 sobre un plato creado por otro usuario.<br>• Borra solo los platos que crea, con el token de admin.<br>• No rebajó ninguna comprobación.<br>Volvimos a ejecutar `npm test` con la base reseteada y salió lo mismo. |
| 28-11 | Agente `api-tester` | (Del mismo informe.) | Puntos ambiguos del README:<br>① `mios=false` sin sesión<br>② el límite de 16 KB no estaba en el README<br>③ el `field` del PATCH vacío<br>④ `sort`/`page` en `/stats` | **Aceptados como fallos de documentación.** Se corrigió el README (§6, §6.3 y §6.4). No se cambió el código: el comportamiento ya era el correcto. Con la API reiniciada y la base reseteada, `npm test` sigue en 17/17. |
| 28-11 | Agente `ux-ui` | Propuesta JSX de la vista de detalle sin ver nuestra `PlatoDetailPage.jsx` (encargo completo en [`agents.md`](agents.md#2-agente-uxui-ux-ui)). | [`ux/PlatoDetail.proposal.jsx`](ux/PlatoDetail.proposal.jsx) y [`ux/PlatoDetail.notes.md`](ux/PlatoDetail.notes.md). | **Aceptado en parte**, se detalla abajo. |
| 28-11 | Claude | Prueba de la interfaz con un navegador automático (Chromium) a 1280 y 390 px. | 17 pasos: lista y paginación; búsqueda con debounce; ruta protegida; error de login; errores Zod por campo; crear; recargar sin perder la sesión; renombrar; borrar con el diálogo; permisos; `mios`; dos 404; token falso; móvil sin scroll horizontal. | **Aceptado.** Se repitió después de integrar la propuesta UX/UI, también con un id en mayúsculas. |
| 29-11 | Farid (prueba en su ordenador) | Arrancar la P2 en Windows siguiendo el README. | Cuatro tropiezos: `MODULE_NOT_FOUND` (faltaba `npm install`), `localhost:3000` respondía «Ruta no encontrada» (en P1 ahí estaba la web), `ECONNREFUSED 127.0.0.1:5432` (PostgreSQL no estaba instalado) y la web dejaba de responder al cerrar su terminal. | **Resuelto.** Instalado PostgreSQL 17 y creada la base `linguinis` en pgAdmin. **Cambio en el código:** `GET /` de la API responde ahora un JSON que indica que la web está en `http://localhost:5173`, para que nadie piense que la API está rota. Las 17 pruebas del tester siguen pasando. |
| 29-11 | Farid (revisión de la web) | Revisar la carta en el navegador. | Dos problemas de presentación: la Pizza Mozzarella y la Pizza Margherita tenían **la misma foto** (`margherita.jpg`, puesta así en el seed) y la primera página salía llena de ilustraciones genéricas, porque el orden por nombre mezclaba platos con y sin foto. | **Corregido a petición de Farid.** El seed ya no repite foto (la Mozzarella queda sin foto propia hasta tener una suya). Primero se probó una opción «Con foto primero» en el desplegable, pero Farid la **rechazó**: quería que fuera siempre así, no una opción. Ahora el modelo ordena siempre `ORDER BY (p.image_url IS NULL), <columna elegida>, p.id`: los platos con foto van primero en cualquier orden y el orden elegido se aplica dentro de cada grupo. README §6.3 y §7.1 actualizados. |
| 29-11 | Farid + Claude | Ajustar las pruebas del tester al cambio de contrato anterior. | Dos comprobaciones de `AI/blackbox.cjs` (orden por precio y por fecha) suponían que toda la lista iba ordenada solo por esa columna. | **Corregido.** Ahora comprueban que los platos con foto van primero y que cada grupo está ordenado. El resto del archivo del agente no se tocó. `npm test`: 17/17. |
| 29-11 | Claude (revisión de código pedida por Farid antes del commit) | Repasar el código buscando fallos. | Dos fallos de la lista y una mejora de seguridad: ① en una página más allá del final (`?page=9`, o al borrar el último plato de la última página) salía «Todavía no hay platos», que es falso; ② el aviso «… se ha borrado de la carta» volvía a salir al recargar, porque se quedaba guardado en el historial del navegador; ③ `jwt.verify` no fijaba el algoritmo. | **Corregido y probado en el navegador.** ① Ahora dice «Esta página está vacía: solo hay N páginas» con un botón «Ir a la página 1». ② El aviso se lee una vez y se borra del historial. ③ `jwt.verify(..., { algorithms: ['HS256'] })`. `npm test`: 17/17. **Anotado sin cambiar:** el login tarda un poco más cuando el correo existe (bcrypt solo se ejecuta entonces), así que en teoría se podría deducir qué correos están registrados midiendo tiempos. Para una práctica local lo dejamos documentado. |

## Agente UX/UI: propuesta de la vista de detalle

Comparamos la propuesta con nuestra `client/src/pages/PlatoDetailPage.jsx` en los cuatro aspectos que pide el enunciado.

| Aspecto | Qué propuso el agente | Decisión |
| --- | --- | --- |
| **Integración: datos de otro id** | Usar los datos solo si `data.id` coincide con el `:id` de la URL, **comparando en minúsculas**. | **Aceptado: detectó un defecto nuestro.** Nuestra versión comparaba `plato.id !== id` sin pasar a minúsculas. PostgreSQL acepta un UUID en mayúsculas pero lo devuelve en minúsculas, así que `/platos/<UUID EN MAYÚSCULAS>` se quedaba en «Cargando…» para siempre. El mismo fallo estaba en `PlatoFormPage.jsx`. Corregido en los dos archivos y comprobado en el navegador. |
| **Integración: borrado** | Si el `DELETE` falla, enseñar el error **dentro del diálogo** (donde está el foco). Si da 404, tratarlo como éxito porque otro ya lo borró. Usar `navigate('/', { replace: true })`. | **Aceptado.** Antes cerrábamos el diálogo y el error aparecía fuera, lejos del foco. Con `replace`, el botón «atrás» no vuelve a un plato borrado. |
| **Integración: 404** | Repetir el HTML de la página 404 dentro del detalle. | **Corregido:** reutilizamos nuestro `NotFoundPage` con un texto propio, para no tener el mismo HTML dos veces. |
| **Semántica** | `<article aria-labelledby>` con un solo `<h1>`; `<dl>` para los datos; la fecha en `<time dateTime>`; «Precio:» oculto para lectores de pantalla; `<Link>` para Editar y `<button>` para Borrar; `<title>` de React 19. | **Aceptado**, salvo la fila «Categoría» del `<dl>`, que **descartamos** porque la categoría ya sale encima del nombre. |
| **Semántica: foto** | `alt=""` para la ilustración genérica, que es decorativa y no es una foto de ese plato. | **Aceptado.** Teníamos «Ilustración genérica de pizza», que no aporta nada. |
| **Estados de interfaz** | Cargando, error con Reintentar, 404 y éxito, más un `<h1>` oculto en el estado de error. | **Aceptado**, salvo el `<h1>` oculto, que **descartamos**: el mensaje de error ya tiene `role="alert"`. |
| **Claves de listas** | La vista de detalle no tiene listas. | **Revisado aparte:** `PlatosPage` usa `key={plato.id}` y el selector de fotos `key={img.valor}`. Ninguna clave usa el índice. |
| **Lo que avisó para revisar** (13 puntos) | Rutas `/` y `/platos/:id/editar`, que la lista lea `location.state.aviso`, tipos de `user.id`, 401 durante el borrado, imagen rota, foco al cambiar de página… | **Comprobados uno a uno.** Las rutas y el aviso ya existían y los tipos son números en los dos lados. **Descartados por ahora** el `onError` para imágenes rotas (solo se eligen fotos locales) y mover el foco al cambiar de página. Quedan anotados como mejoras. |

**Defecto encontrado gracias a un agente.** El fallo del UUID en mayúsculas lo introdujo la IA que escribió el cliente (Claude) y lo detectó el agente UX/UI. Commit de la corrección: [e7174a0](https://github.com/FaridKoutrach/g247-labs-FaridKoutrach/commit/e7174a0c4cfb48f9fc70b9c85263354a33ee1016) (es el commit con el que se subió la P2: la corrección se hizo antes del primer commit, así que va incluida en él).

## Reflexión: tiempo ahorrado y qué necesitó revisión

- **Tiempo ahorrado.** El tester escribió y ejecutó 149 comprobaciones HTTP por roles en unos 3 minutos. A mano serían varias horas, sobre todo las de 403 frente a admin, que necesitan crear platos con un usuario y probarlos con otro. La propuesta UX/UI tardó menos de 2 minutos y nos hizo revisar la vista de detalle con una lista de comprobación que no teníamos.
- **Qué necesitó revisión.**
  - El tester no encontró fallos de código, pero sí **cuatro huecos del README**: escribimos el contrato pensando en el código, no en alguien que solo lee el README.
  - La propuesta UX/UI no se podía copiar tal cual: duplicaba la página 404 y añadía un dato repetido.
  - Lo más valioso fue un defecto real (el UUID en mayúsculas) que ni nosotros ni la prueba del navegador habíamos visto, porque todas las URLs que genera la app van en minúsculas.
- **Lo que no hacen los agentes.** No sustituyen la prueba manual ni la explicación: cada integrante debe poder justificar por qué un 403 va después de un 404, o por qué el propietario sale del token. Por eso cada parte se explicó comparándola con P1 antes de aceptarla.

## Límites de la revisión

- El tester es de caja negra: no ve la arquitectura, no fuerza errores 500, no prueba la concurrencia ni la caducidad real del token (1 hora).
- Las 149 comprobaciones no garantizan que no haya fallos fuera de esos casos.
- La propuesta UX/UI no se ejecutó tal cual; lo que se integró se probó en el navegador.

## Revisión personal de los integrantes

Cada integrante escribe su parte con sus palabras y la sube con su propia cuenta de GitHub. Guía de preguntas:

- ¿Qué has leído y probado tú mismo?
- ¿Qué salida de la IA aceptaste, cuál corregiste o rechazaste, y por qué?
- ¿Qué problema te encontraste y cómo lo resolviste?
- ¿Qué has aprendido sobre bases de datos, autenticación y React?

### Farid Koutrach

**Qué he probado.** Arranqué la práctica en mi ordenador: instalé PostgreSQL, creé la base `linguinis` y levanté la API (puerto 3000) y la web (puerto 5173). La carta carga los 26 platos con sus estadísticas.

**Errores que encontré.** La Pizza Mozzarella y la Margherita tenían la misma foto, y la primera página salía llena de dibujos genéricos. Pedí quitar la foto repetida y que los platos con foto salgan siempre primero. Primero se hizo como una opción del desplegable («Con foto primero»), pero la rechacé: lo quería siempre así, no como opción.

**Qué pedí a la IA.** Construir la P2 sobre la P1 sin hacer commits y explicándome cada cambio, y arreglar lo que nos dijo el profesor de la foto: ahora la foto se guarda con el plato y no depende del nombre.

**Problemas que tuve.** `MODULE_NOT_FOUND` porque faltaba `npm install`; `ECONNREFUSED 5432` porque no tenía PostgreSQL instalado; y en `localhost:3000` no salía la web porque ahora está en el 5173 (y hay que tener las dos terminales abiertas).

**Qué he aprendido.** Que ahora hay tres piezas: PostgreSQL guarda los datos, la API los pide con SQL y la web se los pide a la API; si falta una, no funciona. Y que el orden de la carta lo decide el SQL (`ORDER BY`).

*Las pruebas, los errores encontrados y las decisiones son míos; Claude me ayudó a redactarlo.*

### Jorge Nuño

**Qué he revisado.** La parte de React: `client/src/api.js`, `auth/AuthContext.jsx` y `hooks/useFetch.js`, y la propuesta del agente UX/UI en `AI/ux/` comparada con nuestra `PlatoDetailPage.jsx`.

**Qué he leído y comprobado.** `api.js` bloque a bloque: añade `Authorization: Bearer` si hay sesión; `fetch` solo falla si no hay respuesta (API apagada, que se convierte en status 0, o una cancelación), así que, como en P1, hay que mirar `respuesta.ok`; `ApiError` convierte los errores de Zod en `{ campo: mensaje }` para enseñarlos junto a cada campo; y un 401 solo cierra la sesión si la petición llevaba token, de modo que un login fallido se enseña como «credenciales incorrectas». Como `api.js` no es un componente, no puede usar `useAuth()`: `AuthContext` le pasa el token y el `logout` con `setToken` y `setOnUnauthorized`. `useFetch` se reutiliza en la lista, las estadísticas, el detalle y el formulario, y cancela la petición anterior con `AbortController`.

**Agentes.** Estoy de acuerdo con lo aceptado y lo descartado. Lo más útil fue el UUID en mayúsculas, que `PlatoDetailPage.jsx` corrige ahora comparando con `id.toLowerCase()`.

**Qué cambiaría.** En `api.js`, el `.catch(() => null)` que lee el cuerpo también se traga una cancelación que llegue justo mientras se lee la respuesta: `api()` devuelve `null`, `useFetch` lo guarda y la lista se vaciaría un instante. Claude lo reprodujo con una prueba en Node. En local es muy raro, así que lo dejo anotado.

**Qué he aprendido.** Que en P2 la web (5173) y la API (3000) son orígenes distintos, y por eso hacen falta la dirección completa de la API y CORS; que centralizar las peticiones en un módulo evita repetir el token y las comprobaciones en cada página; y que lo que propone un agente hay que revisarlo antes de integrarlo.

*La revisión es mía; Claude me guio por el código y me ayudó a redactarla.*
