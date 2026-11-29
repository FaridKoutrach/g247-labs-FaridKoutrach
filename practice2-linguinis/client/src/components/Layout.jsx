// LAYOUT: cabecera + contenido de cada página (<Outlet />) + pie. Se repite en todas las rutas.
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function cerrarSesion() {
    logout();
    navigate('/');
  }

  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="site-header">
        {/* Enlaces INTERNOS con <Link>: misma pestaña y sin recargar la página. */}
        <Link className="brand" to="/">
          <img src="/images/linguini.png" alt="" width="54" height="54" />
          Linguinis<span>PIZZERIA</span>
        </Link>
        <nav aria-label="Principal" className="main-nav">
          <NavLink to="/" end>Carta</NavLink>
          {user && <NavLink to="/platos/nuevo">Nuevo plato</NavLink>}
          {user ? (
            <div className="session">
              <span className="session-user" title={user.email}>
                {user.email}
                {isAdmin && <span className="badge">admin</span>}
              </span>
              <button type="button" className="button ghost" onClick={cerrarSesion}>Cerrar sesión</button>
            </div>
          ) : (
            <NavLink to="/login" className="button ghost">Iniciar sesión</NavLink>
          )}
        </nav>
      </header>

      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <span>Linguinis Pizzeria · Farid Koutrach y Jorge Nuño · Práctica 2</span>
        {/* Enlace EXTERNO: nueva pestaña con rel="noopener noreferrer" (comentario del profesor en P1). */}
        <a href="https://www.google.com/maps/search/?api=1&query=pizzeria+Madrid" target="_blank" rel="noopener noreferrer">
          Cómo llegar<span className="sr-only"> (se abre en una pestaña nueva)</span> ↗
        </a>
      </footer>
    </>
  );
}
