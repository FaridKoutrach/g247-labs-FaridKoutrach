// LOGIN (y registro). Al entrar, vuelve a la página que se quería visitar.
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from || '/';

  const [modo, setModo] = useState('login'); // 'login' | 'registro'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (user) return <Navigate to={destino} replace />;

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setErrorGeneral('');
    try {
      if (modo === 'registro') {
        await api('/auth/register', { method: 'POST', body: { email, password } });
      }
      await login(email, password);
      navigate(destino, { replace: true });
    } catch (err) {
      setErrores(err.fieldErrors || {});
      // 401 → "Correo o contraseña incorrectos."  409 → "Ese correo ya está registrado."
      setErrorGeneral(err.status === 400 ? '' : err.message);
      setEnviando(false);
    }
  }

  const registro = modo === 'registro';

  return (
    <section className="login" aria-labelledby="login-titulo">
      <h1 id="login-titulo">{registro ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
      <p className="muted">{registro ? 'Las cuentas nuevas son de usuario normal.' : 'Entra para añadir y editar tus platos.'}</p>

      <form className="editor" onSubmit={enviar} noValidate>
        <div className="field">
          <label htmlFor="email">Correo</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={errores.email ? true : undefined} aria-describedby={errores.email ? 'email-error' : undefined} />
          {errores.email && <small id="email-error" className="field-error">{errores.email}</small>}
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete={registro ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.target.value)}
            aria-invalid={errores.password ? true : undefined} aria-describedby={errores.password ? 'password-error' : undefined} />
          {errores.password && <small id="password-error" className="field-error">{errores.password}</small>}
        </div>

        {errorGeneral && <p className="estado estado-error" role="alert">{errorGeneral}</p>}

        <button className="button primary" type="submit" disabled={enviando}>
          {enviando ? 'Un momento…' : registro ? 'Crear cuenta y entrar' : 'Entrar'}
        </button>
      </form>

      <button type="button" className="text-button" onClick={() => { setModo(registro ? 'login' : 'registro'); setErrores({}); setErrorGeneral(''); }}>
        {registro ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
      </button>
    </section>
  );
}
