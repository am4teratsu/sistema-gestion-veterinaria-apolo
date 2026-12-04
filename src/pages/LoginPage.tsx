import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail, Stethoscope } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './LoginPage.css';

export function LoginPage() {
  const { session, loading, isConfigured, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && session) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setSubmitting(true);
    const { error } = await signIn(email, password);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__header">
          <div className="login-card__icon">
            <Stethoscope size={24} strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="login-card__title">Gestión Clínica Veterinaria</h1>
          <p className="login-card__subtitle">
            Proyecto Grupo Apolo · Acceso al sistema
          </p>
        </div>

        {!isConfigured && (
          <div className="login-alert login-alert--warning" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>
              Falta configurar <code>VITE_SUPABASE_URL</code> y{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> en el archivo <code>.env</code>.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="login-alert login-alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-form__field">
            <label htmlFor="email" className="login-form__label">
              Correo electrónico
            </label>
            <div className="login-form__input-wrap">
              <Mail size={16} className="login-form__input-icon" aria-hidden="true" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="usuario@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting || !isConfigured}
                required
              />
            </div>
          </div>

          <div className="login-form__field">
            <label htmlFor="password" className="login-form__label">
              Contraseña
            </label>
            <div className="login-form__input-wrap">
              <Lock size={16} className="login-form__input-icon" aria-hidden="true" />
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting || !isConfigured}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="login-form__submit"
            disabled={submitting || !isConfigured}
          >
            {submitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="login-card__footer">
          El acceso está restringido a usuarios autorizados en Supabase Auth.
        </p>
      </div>
    </div>
  );
}
