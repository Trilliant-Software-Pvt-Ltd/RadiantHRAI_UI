import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { PageTransition } from '@/shared/components/animations';

export default function EmployeeLayout() {
  const { pathname } = useLocation();
  return (
    <div className="workspace">
      <aside className="workspace__sidebar">
        <strong>Employee Self-Service</strong>
        <nav aria-label="Employee navigation">
          <NavLink to="/me">My workspace</NavLink>
        </nav>
      </aside>
      <PageTransition className="workspace__main" pageKey={pathname}>
        <Outlet />
      </PageTransition>
    </div>
  );
}
