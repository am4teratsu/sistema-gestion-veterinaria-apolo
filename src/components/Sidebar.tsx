import { NavLink } from 'react-router-dom';
import { Stethoscope, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getVisibleNavItems } from '../utils/navigation';
import { NavIcon } from './NavIcon';
import './Sidebar.css';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { role } = useAuth();
  const visibleItems = getVisibleNavItems(role);
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <div className="sidebar__brand-icon">
            <Stethoscope size={20} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="sidebar__brand-text">
            <span className="sidebar__title">Gestión Veterinaria</span>
            <span className="sidebar__subtitle">Proyecto Grupo Apolo</span>
          </div>
          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label="Cerrar menú lateral"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Navegación principal">
          <span className="sidebar__section-label">Módulos del MVP</span>
          <ul className="sidebar__list">
            {visibleItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                  }
                >
                  <NavIcon name={item.iconName} size={18} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar__footer">
          <p className="sidebar__footer-note">
            Alcance MVP · Sprint 2
          </p>
        </div>
      </aside>
    </>
  );
}
