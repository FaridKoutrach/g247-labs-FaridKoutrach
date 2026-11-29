# Registro de agentes · Práctica 2

Este registro continúa el de la Práctica 1. El de P1 se conserva sin cambios en [`../practice1-linguinis/AI/agents.md`](../../practice1-linguinis/AI/agents.md). En P1 se usó un único **tester de caja negra**, primero con Codex y después con la definición `.claude/agents/api-tester.md`. En P2 hay dos agentes, definidos en `.claude/agents/`:

| Agente | Definición | Qué hace | Puede escribir en |
|---|---|---|---|
| **Tester** (`api-tester`) | [`.claude/agents/api-tester.md`](../.claude/agents/api-tester.md) y skill [`api-test-conventions`](../.claude/skills/api-test-conventions/SKILL.md) | Pruebas HTTP de caja negra del contrato, incluidos los roles | Solo `AI/blackbox.cjs`, `AI/blackbox-results.txt` y `AI/tester-report.md` |
| **UX/UI** (`ux-ui`) | [`.claude/agents/ux-ui.md`](../.claude/agents/ux-ui.md) | Propuesta JSX de una vista del cliente React | Solo `AI/ux/` |

Los dos se lanzaron el 28-11-2026 como subagentes desde una sesión de Claude (claude.ai). A cada uno se le pasó su archivo de definición como instrucciones y un encargo concreto. Se pueden volver a lanzar desde Claude Code con el mismo encargo («Usa el agente api-tester para…», «Usa el agente ux-ui para…»).

---

## 1. Tester de caja negra (`api-tester`)

### Encargo

> Usa el agente api-tester para comprobar que la API de la Práctica 2 cumple el contrato del README, incluidos los permisos por rol. La API ya está arrancada en http://localhost:3000 y la base de datos está recién reseteada con los datos iniciales. Escribe AI/blackbox.cjs siguiendo la skill, ejecútalo con npm test, guarda la salida real en AI/blackbox-results.txt y termina con el reporte en AI/tester-report.md.

Además se le dieron estas reglas explícitas:

- Solo puede leer las secciones del README indicadas y sus archivos de `AI/`. No puede leer `src/`, `db/` ni `client/`, ni consultar PostgreSQL.
- No puede reiniciar la API ni resetear la base de datos.
- Nunca puede inventar resultados ni rebajar una comprobación para que pase.

### Contrato y configuración que recibió

- **Contrato:** el [README](../README.md):
  - §2 Credenciales de demostración (admin, `farid` y `jorge`);
  - §4 Recurso y reglas;
  - §5 Visibilidad y permisos por rol;
  - §6 Contrato HTTP (autenticación, platos, consulta, formatos y errores);
  - §8 Pruebas.
- **Configuración:**
  - `BASE_URL=http://localhost:3000`;
  - base de datos recién reseteada con `npm run db:reset` (3 usuarios y 26 platos);
  - Node 22;
  - `npm test` = `node AI/blackbox.cjs`.

### Comprobaciones, resultados y límites

Están en [`tester-report.md`](tester-report.md), que escribió el propio agente, y en [`blackbox-results.txt`](blackbox-results.txt), la salida real de la ejecución. La revisión que hicimos de su trabajo está en [`review-log.md`](review-log.md).

---

## 2. Agente UX/UI (`ux-ui`)

### Encargo

> Propón el JSX de la vista de DETALLE de un plato (ruta /platos/:id) del cliente React de Linguinis. Debe: pedir el plato con el hook useFetch existente y volver a pedirlo cuando cambie el :id de la ruta; mostrar foto (plato.imagen o la ilustración genérica de su categoría), nombre, categoría, precio en euros, disponibilidad, propietario y fecha de última modificación; mostrar los botones Editar y Borrar solo si el usuario es el propietario o admin; pedir confirmación antes de borrar con un diálogo propio (no window.confirm) y, tras borrar, volver a la carta; y cubrir los estados de carga, error (con reintentar), 404 y éxito. Entrega AI/ux/PlatoDetail.proposal.jsx y AI/ux/PlatoDetail.notes.md.

### Qué recibió

- **Contrato:** README §4 (forma de un plato) y §6 (contrato HTTP).
- **Piezas existentes, solo lectura:**
  - `api.js`, `hooks/useFetch.js` y `auth/AuthContext.jsx`;
  - `components/Estados.jsx` y `components/ConfirmDialog.jsx`;
  - `lib/platos.js` y `styles.css`.
- **No pudo leer `client/src/pages/`:** queríamos una propuesta **independiente** para compararla con nuestra `PlatoDetailPage.jsx`.

### Qué entregó

- [`ux/PlatoDetail.proposal.jsx`](ux/PlatoDetail.proposal.jsx): un componente de 178 líneas, comentado.
- [`ux/PlatoDetail.notes.md`](ux/PlatoDetail.notes.md): sus decisiones, las piezas que reutiliza y 13 puntos para verificar antes de integrar.

### Qué revisamos

Los cuatro puntos que pide el enunciado: **integración** (rutas, hooks, permisos), **semántica**, **estados de interfaz** y **claves de listas**. La revisión punto por punto y qué se aceptó, corrigió o descartó está en [`review-log.md`](review-log.md#agente-uxui-propuesta-de-la-vista-de-detalle).

### Límites

- El agente no ejecutó la app. Sus supuestos sobre el router y la lista los comprobamos nosotros.
- La vista de detalle no tiene listas con `.map()`. Las claves de listas las revisamos en `PlatosPage.jsx`: `key={plato.id}`, no el índice. En el formulario, `key={img.valor}` para las fotos.
