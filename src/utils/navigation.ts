import type { NavItem, UserRole } from '../types';

export const NAV_ITEMS: NavItem[] = [
  {
    path: '/',
    label: 'Inicio',
    subtitle: 'Vista general del sistema',
    iconName: 'home',
  },
  {
    path: '/tutores',
    label: 'Tutores',
    subtitle: 'Registro de clientes',
    iconName: 'users',
  },
  {
    path: '/mascotas',
    label: 'Mascotas',
    subtitle: 'Registro de pacientes',
    iconName: 'paw',
  },
  {
    path: '/citas',
    label: 'Citas',
    subtitle: 'Agendamiento veterinario',
    iconName: 'calendar',
  },
  {
    path: '/historial-clinico',
    label: 'Historial Clínico',
    subtitle: 'Consultas y diagnósticos',
    iconName: 'clipboard',
  },
  {
    path: '/vacunacion',
    label: 'Vacunación',
    subtitle: 'Control de dosis',
    iconName: 'syringe',
  },
  {
    path: '/grooming',
    label: 'Grooming',
    subtitle: 'Servicios de baño y estética',
    iconName: 'scissors',
  },
  {
    path: '/consulta-grpc',
    label: 'Consulta gRPC',
    subtitle: 'Mascotas por tutor',
    iconName: 'network',
  },
  {
    path: '/inventario',
    label: 'Inventario',
    subtitle: 'Control de medicamentos y stock',
    iconName: 'pill',
    adminOnly: true,
  },
  {
    path: '/veterinarios',
    label: 'Veterinarios',
    subtitle: 'Gestión de profesionales',
    iconName: 'stethoscope',
    adminOnly: true,
  },
];

export function getVisibleNavItems(role: UserRole | null): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.adminOnly || role === 'admin');
}
