import { Navigate, Outlet } from 'react-router-dom';
import { AlertCircle, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute() {
  const { session, profile, role, loading, profileError, signOut } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-text-secondary)',
          backgroundColor: 'var(--color-bg)',
          fontSize: '0.95rem',
        }}
      >
        Verificando sesión y permisos...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/iniciar-sesion" replace />;
  }

  if (!profile || !role) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-alert login-alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>
              {profileError ||
                'Tu cuenta necesita configuración de perfil para acceder al sistema.'}
            </span>
          </div>
          <p className="login-card__footer">
            Por seguridad, no se conceden permisos hasta contar con un perfil y
            rol asignados en Supabase.
          </p>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void signOut()}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
