import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { NavIcon } from '../components/NavIcon';
import type { NavItem } from '../types';
import './ModulePlaceholderPage.css';

interface ModulePlaceholderPageProps {
  title: string;
  storyRef: string;
  iconName: NavItem['iconName'];
}

export function ModulePlaceholderPage({
  title,
  storyRef,
  iconName,
}: ModulePlaceholderPageProps) {
  return (
    <section className="placeholder-card">
      <div className="placeholder-card__icon">
        <NavIcon name={iconName} size={24} />
      </div>
      <span className="placeholder-card__tag">{storyRef}</span>
      <h2 className="placeholder-card__title">Módulo de {title}</h2>
      <p className="placeholder-card__text">
        Esta vista corresponde a la estructura inicial de navegación. La
        integración con Supabase y los formularios funcionales de este módulo se
        implementarán en las siguientes etapas.
      </p>
      <Link to="/" className="placeholder-card__back">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Volver al inicio</span>
      </Link>
    </section>
  );
}
