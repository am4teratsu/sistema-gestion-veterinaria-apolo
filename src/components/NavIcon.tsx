import {
  Calendar,
  ClipboardList,
  Home,
  Network,
  PawPrint,
  Pill,
  Scissors,
  Stethoscope,
  Syringe,
  Users,
} from 'lucide-react';
import type { NavItem } from '../types';

interface NavIconProps {
  name: NavItem['iconName'];
  size?: number;
}

const ICON_MAP = {
  home: Home,
  users: Users,
  paw: PawPrint,
  calendar: Calendar,
  clipboard: ClipboardList,
  syringe: Syringe,
  scissors: Scissors,
  network: Network,
  pill: Pill,
  stethoscope: Stethoscope,
} as const;

export function NavIcon({ name, size = 18 }: NavIconProps) {
  const IconComponent = ICON_MAP[name];
  return <IconComponent size={size} strokeWidth={1.8} aria-hidden="true" />;
}
