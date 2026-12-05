import { NavLink, Outlet, Link } from 'react-router-dom';
import { FaHome, FaThLarge, FaReceipt, FaBroom, FaUsers, FaBell } from 'react-icons/fa';
import Avatar from './Avatar.jsx';
import './AppShell.css';

const NAV = [
  { to: '/', label: 'Home', icon: FaThLarge, end: true },
  { to: '/expenses', label: 'Expenses', icon: FaReceipt },
  { to: '/chores', label: 'Chores', icon: FaBroom },
  { to: '/household', label: 'Household', icon: FaUsers },
];

// TODO (Person 1, after auth): replace with the real user + household
const user = { name: 'Resident A', initial: 'A', color: '#E76F51' };
const household = { name: 'Apt 4B', memberCount: 3 };

export default function AppShell() {
  return (
    <div className="shell">
      <nav className="sidenav" aria-label="Main">
        <Link to="/" className="sidenav-brand">
          <FaHome aria-hidden /> <span>Rent Split</span>
        </Link>
        <div className="sidenav-household">
          {household.name} · {household.memberCount} roommates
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
          <Avatar name={user.name} initial={user.initial} color={user.color} />
          <span>{user.name}</span>
        </div>
      </nav>

      <div className="shell-main">
        <header className="topbar">
          {/* Person 3 replaces this with the real notifications bell + panel */}
          <button className="bell" aria-label="Notifications">
            <FaBell aria-hidden />
            <span className="bell-dot" />
          </button>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}