import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { NavIcon } from '../components/NavIcon';
import { useAuth } from '../contexts/AuthContext';
import { getVisibleNavItems } from '../utils/navigation';
import './WelcomePage.css';

export function WelcomePage() {
  const { role } = useAuth();
  const visibleModules = getVisibleNavItems(role).filter(
    (item) => item.path !== '/'
  );
  return (
    <div className="welcome">
      <section className="welcome__hero">
        <div className="welcome__hero-badge">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Estructura base lista</span>
        </div>

        <h2 className="welcome__title">
          Sistema de Gestión Clínica y Control Epidemiológico Veterinario
        </h2>
        <p className="welcome__description">
          Plataforma académica del proyecto Grupo Apolo diseñada para centralizar
          el registro de tutores, mascotas, agendamiento de citas, historial
          clínico y control de vacunación.
        </p>
      </section>

      <section className="welcome__section" aria-labelledby="mvp-modules-title">
        <div className="welcome__section-header">
          <h3 id="mvp-modules-title" className="welcome__section-title">
            Módulos del MVP (Sprint 2)
          </h3>
          <p className="welcome__section-subtitle">
            Selecciona un módulo desde el menú lateral o desde las tarjetas para
            explorar la navegación inicial.
          </p>
        </div>

        <div className="welcome__grid">
          {visibleModules.map((module) => (
            <Link key={module.path} to={module.path} className="module-card">
              <div className="module-card__icon">
                <NavIcon name={module.iconName} size={20} />
              </div>
              <div className="module-card__body">
                <h4 className="module-card__title">{module.label}</h4>
                <p className="module-card__subtitle">{module.subtitle}</p>
              </div>
              <span className="module-card__arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
