// AUTHCONTEXT: guarda la sesión (token + usuario) y la comparte con toda la app.
// Cualquier componente puede hacer  const { user, login, logout } = useAuth();
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setOnUnauthorized, setToken } from '../api.js';

const AuthContext = createContext(null);
const CLAVE = 'linguinis.token';

// localStorage: el token sobrevive a recargar la página (lo pide el enunciado).
// try/catch porque en algunos navegadores (modo privado) localStorage puede fallar.
function leerToken() {
  try { return localStorage.getItem(CLAVE); } catch { return null; }
}
function guardarToken(token) {
  try {
    if (token) localStorage.setItem(CLAVE, token);
    else localStorage.removeItem(CLAVE);
  } catch { /* sin almacenamiento: la sesión dura hasta recargar */ }
}

export function AuthProvider({ children }) {
  // Al arrancar, se recupera el token guardado y se le pasa al módulo api.
  const [token, setTokenState] = useState(() => {
    const guardado = leerToken();
    setToken(guardado);
    return guardado;
  });
  const [user, setUser] = useState(null); // { id, email, role }
  // Mientras se comprueba el token guardado, las rutas protegidas esperan (no mandan al login).
  const [comprobando, setComprobando] = useState(Boolean(token));

  const logout = useCallback(() => {
    guardarToken(null);
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  // Si cualquier petición con token recibe 401, el módulo api llama a logout.
  useEffect(() => {
    setOnUnauthorized(logout);
  }, [logout]);

  // Recuperar la sesión al recargar: ¿el token guardado sigue valiendo? ¿de quién es?
  useEffect(() => {
    if (!token || user) {
      setComprobando(false);
      return;
    }
    api('/auth/me')
      .then(setUser)
      .catch(() => logout()) // token caducado o API apagada → sin sesión
      .finally(() => setComprobando(false));
  }, [token, user, logout]);

  const login = useCallback(async (email, password) => {
    // Si falla (401, 400...), el error sube al formulario de login, que lo enseña.
    const datos = await api('/auth/login', { method: 'POST', body: { email, password } });
    guardarToken(datos.token);
    setToken(datos.token);
    setUser(datos.user);
    setTokenState(datos.token);
  }, []);

  const valor = useMemo(
    () => ({ user, token, comprobando, login, logout, isAdmin: user?.role === 'admin' }),
    [user, token, comprobando, login, logout]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

// Atajo para usar el contexto.
export function useAuth() {
  return useContext(AuthContext);
}

// ¿Puede este usuario editar o borrar este plato? (La API lo vuelve a comprobar: 403.)
export function puedeModificar(user, plato) {
  if (!user || !plato) return false;
  return user.role === 'admin' || user.id === plato.propietario.id;
}
