import { NavLink, Outlet } from 'react-router-dom';

export default function EmployeeLayout() {
  return (
    <div className="workspace">
      <aside className="workspace__sidebar">
        <strong>Employee Self-Service</strong>
        <nav aria-label="Employee navigation">
          <NavLink to="/me">My workspace</NavLink>
        </nav>
      </aside>
      <main className="workspace__main">
        <Outlet />
      </main>
    </div>
  );
}
