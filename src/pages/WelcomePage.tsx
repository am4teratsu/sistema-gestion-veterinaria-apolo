import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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
        <h2 className="welcome__title">
          Sistema de Gestión Clínica y Control Epidemiológico Veterinario Apolo
        </h2>
        <p className="welcome__description">
          Plataforma integral para centralizar la gestión de tutores, mascotas,
          agendamiento de citas, historial clínico y control de vacunación.
        </p>
      </section>

      <section
        className="welcome__section"
        aria-labelledby="system-modules-title"
      >
        <div className="welcome__section-header">
          <h3 id="system-modules-title" className="welcome__section-title">
            Módulos del sistema
          </h3>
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
