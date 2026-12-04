import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types';

interface RoleRouteProps {
  allowedRoles: UserRole[];
}

export function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { role } = useAuth();

  if (!role || !allowedRoles.includes(role)) {
    return (
      <section className="placeholder-card" role="alert">
        <div className="placeholder-card__icon">
          <ShieldAlert size={24} aria-hidden="true" />
        </div>
        <span className="placeholder-card__tag">Acceso restringido</span>
        <h2 className="placeholder-card__title">Acceso denegado</h2>
        <p className="placeholder-card__text">
          No tienes permisos para acceder a este módulo administrativo. Si
          requieres acceso, solicita la configuración de rol correspondiente.
        </p>
        <Link to="/" className="placeholder-card__back">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver al inicio</span>
        </Link>
      </section>
    );
  }

  return <Outlet />;
}
