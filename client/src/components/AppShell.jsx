import { NavLink, Outlet, Link } from 'react-router-dom';
import { FaHome, FaThLarge, FaReceipt, FaBroom, FaUsers } from 'react-icons/fa';
import Avatar from './Avatar.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import NotificationBell from './notifications/NotificationBell.jsx';
import './AppShell.css';

const NAV = [
  { to: '/', label: 'Home', icon: FaThLarge, end: true },
  { to: '/expenses', label: 'Expenses', icon: FaReceipt },
  { to: '/chores', label: 'Chores', icon: FaBroom },
  { to: '/household', label: 'Household', icon: FaUsers },
];

export default function AppShell() {
  const { user, household, members, logout } = useAuth();
  const me = members.find((m) => m.id === user.id) ?? { initial: user.name[0], color: '#0F4C5C' };

  return (
    <div className="shell">
      <nav className="sidenav" aria-label="Main">
        <Link to="/" className="sidenav-brand">
          <FaHome aria-hidden /> <span>Rent Split</span>
        </Link>
        <div className="sidenav-household">
          {household.name} · {members.length} {members.length === 1 ? 'member' : 'roommates'}
        </div>

        <ul className="sidenav-links">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className="sidenav-link">
                <Icon aria-hidden /> <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="sidenav-user">
          <Avatar name={user.name} initial={me.initial} color={me.color} />
          <span style={{ flex: 1 }}>{user.name}</span>
          <button className="sidenav-logout" onClick={logout}>Log out</button>
        </div>
      </nav>

      <div className="shell-main">
        <header className="topbar">
          <NotificationBell />
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}