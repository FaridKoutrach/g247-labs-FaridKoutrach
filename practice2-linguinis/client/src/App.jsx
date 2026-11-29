// RUTAS DE LA APLICACIÓN. Cada dirección muestra una página.
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import PlatosPage from './pages/PlatosPage.jsx';
import PlatoDetailPage from './pages/PlatoDetailPage.jsx';
import PlatoFormPage from './pages/PlatoFormPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<PlatosPage />} />                  {/* listado */}
        <Route path="/login" element={<LoginPage />} />              {/* login */}

        {/* Crear y editar: solo con sesión. Sin sesión → /login */}
        <Route element={<ProtectedRoute />}>
          <Route path="/platos/nuevo" element={<PlatoFormPage />} />
          <Route path="/platos/:id/editar" element={<PlatoFormPage />} />
        </Route>

        <Route path="/platos/:id" element={<PlatoDetailPage />} />    {/* detalle */}
        <Route path="*" element={<NotFoundPage />} />                {/* 404 */}
      </Route>
    </Routes>
  );
}
