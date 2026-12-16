import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { PowerIcon } from './PowerIcon.jsx';

export function Shell() {
  const { user, logout, isAdmin } = useAuth();

  return (
    <div className="app-shell">
      <nav className="app-nav">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SecretSync</span>
        </div>
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          Dashboard
        </NavLink>
        <NavLink to="/projects" className={({ isActive }) => (isActive ? 'active' : '')}>
          Projects
        </NavLink>
        <NavLink to="/review" className={({ isActive }) => (isActive ? 'active' : '')}>
          Review queue
        </NavLink>
        {isAdmin && (
          <NavLink to="/users" className={({ isActive }) => (isActive ? 'active' : '')}>
            Users
          </NavLink>
        )}
        <div className="app-nav-footer">
          <ThemeToggle />
          <div className="app-nav-user">
            <span className="avatar" aria-hidden="true">{user?.username?.[0]}</span>
            <div className="app-nav-user-info">
              <span className="username">{user?.username}</span>
              <span className="muted">{user?.role}</span>
            </div>
          </div>
          <button type="button" className="btn btn-danger" style={{ width: '100%' }} onClick={logout}>
            <PowerIcon />
            Log out
          </button>
        </div>
      </nav>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
