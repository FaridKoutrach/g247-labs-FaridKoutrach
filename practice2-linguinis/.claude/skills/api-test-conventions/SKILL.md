---
name: api-test-conventions
description: Convención para escribir y ejecutar las pruebas HTTP de caja negra de la API de Linguinis (AI/blackbox.cjs), con autenticación JWT y roles. Úsala siempre que crees, amplíes o ejecutes esas pruebas.
---

# Convención de pruebas de la API (Linguinis · P2)

## Dónde va cada cosa
- Pruebas: `AI/blackbox.cjs` (un solo archivo).
- Salida de la última ejecución: `AI/blackbox-results.txt`.
- Informe del agente: `AI/tester-report.md` (se añade al final).
- Nada de pruebas dentro de `src/`, `db/` ni `client/`.

## Cómo se escriben
- Node 20+ y solo `fetch`, `node:assert/strict` y `node:crypto`. Sin Jest, sin Supertest, sin `require` de la app ni de `pg`: se prueba por HTTP como un cliente cualquiera.
- La URL sale de `BASE_URL` (por defecto `http://localhost:3000`).
- Una función `request(path, { method, body, token, raw, type })` añade `Authorization: Bearer <token>` cuando se le pasa un token.
- Las pruebas se agrupan con `group('qué se comprueba', async () => { ... })`. Cada grupo imprime `PASS` o `FAIL` con su nombre.
- Cada comprobación mira el código de estado, las cabeceras importantes (`Location`, `Content-Type`) y el cuerpo.
- Errores 400: el cuerpo es `{ errors: [{ field, message }] }` y se comprueba la lista de `field`, no el texto. Resto de errores: `{ error: '...' }` sin `stack`.

## Roles y datos de prueba
- Al empezar, se hace login con las credenciales de demostración del README (un admin y dos usuarios) y se guardan los tres tokens.
- Cada ejecución genera un prefijo único `BB-<uuid>`. Todos los platos que crea llevan ese prefijo en el nombre y todos los usuarios que registra, en el correo (`bb-<uuid>@test.local`).
- No se supone el número exacto de platos de la colección.
- Se apunta cada plato creado y en `finally` se borra SOLO ese plato, con el token de admin. Los usuarios registrados no se pueden borrar por la API: se dice en el informe.
- Nunca se modifica ni se borra un plato que no haya creado la prueba. Para probar el 403 sobre un plato ajeno, primero se crea con el token del otro usuario.

## Cómo se ejecuta y se informa
1. `npm run db:reset` (base con los datos iniciales) y, en otra terminal, `npm start`.
2. `npm test` (equivale a `node AI/blackbox.cjs`).
3. Al final se imprime un resumen JSON: `groups`, `passed`, `failed`, `responsesChecked` y `leftoverOwnedIds` (debe ser `[]`).
4. La salida real se copia a `AI/blackbox-results.txt`. Nunca se inventan resultados.
