// MÓDULO API: TODAS las peticiones a la API pasan por aquí (como pedir() en P1).
// Novedades respecto a P1:
//   1) añade el token:  Authorization: Bearer <token>
//   2) si una petición CON token recibe 401 (token caducado), cierra la sesión.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

let token = null; // el token de la sesión actual (lo pone AuthContext)
let alRecibir401 = () => {}; // qué hacer si el token ya no vale (lo pone AuthContext)

export function setToken(nuevo) {
  token = nuevo;
}

export function setOnUnauthorized(funcion) {
  alRecibir401 = funcion;
}

// Error con la información de la respuesta: status (400, 401...) y errores por campo.
export class ApiError extends Error {
  constructor(status, datos) {
    super(datos?.error || (status === 400 ? 'Revisa los campos marcados.' : `Error ${status}`));
    this.status = status;
    this.fieldErrors = {}; // { precio: 'El precio debe ser...', nombre: '...' }
    for (const e of datos?.errors || []) {
      if (!this.fieldErrors[e.field]) this.fieldErrors[e.field] = e.message;
    }
  }
}

export async function api(ruta, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const conToken = Boolean(token);
  if (conToken) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(API_URL + ruta, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal // permite cancelar la petición si el componente ya no la necesita
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, { error: 'No se pudo conectar con la API. ¿Está encendida?' });
  }

  // 204 (DELETE) no trae cuerpo.
  const datos = respuesta.status === 204 ? null : await respuesta.json().catch(() => null);

  // Igual que en P1: fetch NO falla con un 400 o un 404, hay que mirar respuesta.ok.
  if (!respuesta.ok) {
    // 401 en una petición que llevaba token = la sesión ha caducado → cerrar sesión.
    // (En el login no hay token todavía: ese 401 es "credenciales incorrectas" y no cierra nada.)
    if (respuesta.status === 401 && conToken) alRecibir401();
    throw new ApiError(respuesta.status, datos);
  }
  return datos;
}
