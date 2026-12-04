import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getVisibleNavItems } from '../utils/navigation';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import './Layout.css';

export function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const { role } = useAuth();

  const currentRoute = getVisibleNavItems(role).find(
    (item) => item.path === pathname
  );

  return (
    <div className="layout">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="layout__content-wrapper">
        <Header
          title={currentRoute?.label ?? 'Inicio'}
          subtitle={currentRoute?.subtitle}
          onOpenMenu={() => setIsSidebarOpen(true)}
        />

        <main className="layout__main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
