import { NavLink, Outlet } from 'react-router-dom';
import { env } from '@/config/env';

export default function AdminLayout() {
  return (
    <div className="workspace">
      <aside className="workspace__sidebar">
        <strong>{env.appName}</strong>
        <nav aria-label="Admin navigation">
          <NavLink to="/core-settings/setup">Home</NavLink>
          <NavLink to="/core-settings/setup">Core settings</NavLink>
        </nav>
      </aside>
      <main className="workspace__main">
        <Outlet />
      </main>
    </div>
  );
}
