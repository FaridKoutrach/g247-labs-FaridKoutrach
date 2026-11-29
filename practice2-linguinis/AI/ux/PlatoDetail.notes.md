# PlatoDetail — notas de la propuesta (agente UX/UI)

Propuesta de la vista de detalle de un plato (`/platos/:id`). Archivo: `AI/ux/PlatoDetail.proposal.jsx`.
**No está integrada**: no se ha tocado nada de `client/`. Tampoco se ha leído `client/src/pages/`, así que es una propuesta independiente para comparar con la vuestra.

## 1. Decisiones

### Estados de la interfaz (en este orden)
| Condición | Qué se ve |
|---|---|
| `error.status === 404` | Página 404 propia (clases `.not-found`), con `<h1>` y enlace a la carta. Cubre también un `:id` que no es UUID, porque la API responde 404 en los dos casos (README §6.2). |
| Otro `error` (0 sin conexión, 500…) | `<ErrorMensaje>` con **Reintentar** (`reload` de `useFetch`) y un `<h1>` solo para lectores de pantalla (`.sr-only`). |
| Aún no hay plato de **este** id | `<Cargando texto="Cargando el plato…">` (`role="status"`). |
| Éxito | `<article>` con foto, nombre, precio, disponibilidad, `<dl>` de datos y acciones. |

No hay estado «vacío»: en un detalle, «no hay datos» es el 404.

### Datos de un id anterior
`useFetch` **conserva `data` mientras carga** (bien para la lista, mal para el detalle: al pasar de `/platos/A` a `/platos/B` se vería A con la URL de B). Por eso la vista solo usa `data` si `data.id` coincide con el `:id` de la URL (comparado en minúsculas, porque PostgreSQL devuelve el UUID en minúsculas). Si no coincide → «Cargando». No hace falta tocar el hook.

### Semántica
- `<article aria-labelledby="plato-nombre">` con un único `<h1>` (el nombre). El diálogo usa `<h2>` (ya viene en `ConfirmDialog`).
- `<dl>` para Categoría, Propietario y Última modificación. La fecha va en `<time dateTime="…">` con formato `es-ES` («28 de noviembre de 2026, 15:05»).
- Precio con `<span class="sr-only">Precio: </span>` delante: visualmente es solo una cifra grande.
- **Editar** es navegación → `<Link>`. **Borrar** es una acción → `<button>`. **Volver a la carta** → `<Link>`, visible en todos los estados (también en el 404 y en el error).
- React 19 permite renderizar `<title>` dentro del componente y lo sube al `<head>`: la pestaña muestra «Pizza Mozzarella · Linguinis».

### Foto
- `fotoDe(plato)` devuelve `plato.imagen` o la ilustración genérica de la categoría.
- Foto propia → `alt="Foto de <nombre>"`. Ilustración genérica → `alt=""` (decorativa: no es una foto de ese plato y el nombre ya está en el `<h1>`).

### Disponibilidad
Texto «Disponible» / «Agotado» con las clases `.disponible` / `.no-disponible`: la información no depende solo del color.

### Permisos
Los botones salen solo si `puedeModificar(user, plato)` (propietario o admin). Es comodidad de interfaz; la API vuelve a comprobarlo con 403.

### Borrado
1. «Borrar plato» abre `ConfirmDialog` (nada de `window.confirm`). Al abrir, el foco está en **Cancelar** (la opción segura); Esc cierra.
2. «Sí, borrar» → `DELETE /platos/:id` con `api()`. Mientras tanto, `ocupado` desactiva los botones y muestra «Borrando…».
3. **204** → `navigate('/', { replace: true, state: { aviso } })`. `replace` para que «atrás» no vuelva a un plato que ya no existe.
4. **404** al borrar (lo borró otra pestaña o persona) → se trata como éxito: se vuelve a la carta con «Ese plato ya no existía.».
5. **403 / 401 / 0 / 500** → el mensaje sale **dentro del diálogo** con `role="alert"` (ahí está el foco), y se puede volver a intentar o cancelar.

## 2. Piezas existentes que reutiliza
| Pieza | Para qué |
|---|---|
| `hooks/useFetch.js` | `GET /platos/:id`, vuelve a pedir al cambiar la ruta, `reload` para Reintentar. |
| `api.js` (`api`, `ApiError`) | El `DELETE`, con token; usa `err.status` y `err.message`. |
| `auth/AuthContext.jsx` (`useAuth`, `puedeModificar`) | Usuario actual y regla propietario-o-admin. |
| `components/Estados.jsx` (`Cargando`, `ErrorMensaje`) | Estados de carga y error. |
| `components/ConfirmDialog.jsx` | Confirmación del borrado. |
| `lib/platos.js` (`fotoDe`, `euros`) | Foto o genérica, precio en euros. |
| `styles.css` | `.detalle`, `.volver`, `.detalle-grid`, `.detalle-foto`, `.detalle-precio`, `.disponible`, `.no-disponible`, `.detalle-datos`, `.acciones`, `.button`, `.primary`, `.danger-outline`, `.not-found`, `.not-found-code`, `.muted`, `.sr-only`, `.field-error`. No hace falta CSS nuevo. |

No añade librerías.

## 3. Qué debe verificar el equipo antes de integrar
Supuestos que he hecho y que no he podido comprobar (no he leído `pages/` ni el router ni ejecutado la app):

1. **Ruta de la carta = `/`.** Si la carta está en otra ruta (`/platos`), cambiad los tres sitios donde aparece `'/'`.
2. **Ruta de edición = `/platos/:id/editar`.** Comprobadlo en el router.
3. **Aviso tras borrar.** La propuesta envía `state: { aviso }` al navegar. Solo se verá si la página de la carta lee `location.state?.aviso` y lo pinta (existe la clase `.aviso`, pero no sé si la lista lo hace). Si no, o se añade allí o se quita el `state`.
4. **Tipos de `user.id` y `propietario.id`.** `puedeModificar` compara con `===`. En el README ambos son números (`/auth/me` y `propietario.id: 2`); si alguno llegara como texto, el propietario no vería los botones.
5. **Sesión recuperándose.** Mientras `AuthContext` comprueba el token (`comprobando`), `user` es `null` y los botones no salen; aparecen al llegar `/auth/me`. Es correcto, pero puede verse un pequeño salto.
6. **401 al borrar.** `api.js` llama a `logout()`: los botones desaparecen y el diálogo sigue abierto con el mensaje. Al cerrarlo, el foco no puede volver al botón «Borrar» (ya no existe) y cae en `<body>`. Decidid si en ese caso hay que mandar al login.
7. **Un render con el error del id anterior.** Si `/platos/A` dio error y se navega a `/platos/B`, durante un render (antes de que el efecto de `useFetch` limpie `error`) se ve todavía el error de A. Es un instante; arreglarlo bien exige que el hook guarde a qué ruta pertenece el error. Lo dejo anotado, no lo he tocado.
8. **Imagen rota.** Si `plato.imagen` es una URL `https://…` que ya no existe, se verá el icono de imagen rota. Se podría añadir un `onError` que cambie a la genérica; no lo he puesto para mantener el componente simple.
9. **Foco al cambiar de página.** No muevo el foco al `<h1>`: supongo que el layout ya lo lleva a `<main>` al navegar (hay `main:focus { outline: none }` en el CSS). Comprobadlo.
10. **`<title>` de React 19.** Solo se pone en el estado de éxito. Si el resto de páginas no gestionan el título, en 404/error se quedará el de la página anterior; valorad ponerlo también ahí o quitarlo si ya lo hacéis de otra forma.
11. **`id="plato-nombre"` y `id="dialog-titulo"`** son fijos: correcto porque solo hay un detalle y un diálogo por página.
12. **Rutas de import**: suponen que el archivo va en `client/src/pages/`. `PlatoDetail` se exporta por defecto; ajustad el import en el router si usáis exportaciones con nombre.
13. **Formato de fecha**: `formatoFecha` está definido en el propio archivo. Si otra vista lo necesita, moverlo a `lib/platos.js` junto a `euros`.
