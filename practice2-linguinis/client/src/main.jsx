// PUNTO DE ENTRADA: React pinta <App /> dentro de <div id="root"> de index.html.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import App from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter: permite tener varias "páginas" (/, /platos/:id, /login...) sin recargar. */}
    <BrowserRouter>
      {/* AuthProvider: la sesión (token y usuario) está disponible en toda la app. */}
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
