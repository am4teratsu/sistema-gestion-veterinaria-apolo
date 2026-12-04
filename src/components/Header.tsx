import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './Header.css';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onOpenMenu: () => void;
}

export function Header({ title, subtitle, onOpenMenu }: HeaderProps) {
  const { profile, role, signOut } = useAuth();

  const fullName = profile?.full_name?.trim() || 'Usuario';

  const roleLabel =
    role === 'admin'
      ? 'Administrador'
      : role === 'veterinarian'
        ? 'Veterinario'
        : null;

  return (
    <header className="header">
      <div className="header__left">
        <button
          type="button"
          className="header__menu-btn"
          onClick={onOpenMenu}
          aria-label="Abrir menú lateral"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="header__title">{title}</h1>
          {subtitle && <p className="header__subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="header__right">
        <div className="header__user-info">
          <span className="header__user-name">{fullName}</span>
          {roleLabel && (
            <span className="header__user-role">{roleLabel}</span>
          )}
        </div>
        <button
          type="button"
          className="header__logout-btn"
          onClick={() => void signOut()}
        >
          <LogOut size={16} aria-hidden="true" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </header>
  );
}
