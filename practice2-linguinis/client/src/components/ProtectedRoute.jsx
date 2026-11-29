// RUTA PROTEGIDA: si no hay sesión, redirige al login y recuerda adónde quería ir.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { Cargando } from './Estados.jsx';

export default function ProtectedRoute() {
  const { user, comprobando } = useAuth();
  const location = useLocation();

  // Al recargar, primero se comprueba el token guardado; mientras tanto, no se decide nada.
  if (comprobando) return <Cargando texto="Comprobando la sesión…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
