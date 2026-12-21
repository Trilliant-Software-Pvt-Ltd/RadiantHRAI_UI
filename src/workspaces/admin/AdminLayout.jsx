import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { env } from '@/config/env';
import { PageTransition } from '@/shared/components/animations';

export default function AdminLayout() {
  const { pathname } = useLocation();
  return (
    <div className="workspace">
      <aside className="workspace__sidebar">
        <strong>{env.appName}</strong>
        <nav aria-label="Admin navigation">
          <NavLink to="/core-settings/setup">Home</NavLink>
          <NavLink to="/core-settings/setup">Core settings</NavLink>
        </nav>
      </aside>
      <PageTransition className="workspace__main" pageKey={pathname}>
        <Outlet />
      </PageTransition>
    </div>
  );
}
