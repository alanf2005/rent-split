import { Link, Navigate } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import Card from '../components/Card.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Welcome() {
  const { user, household, logout } = useAuth();
  if (household) return <Navigate to="/" replace />; // already in one

  return (
    <div className="center-page">
      <div className="brand"><FaHome /> Rent Split</div>
      <Card>
        <div className="stack" style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.5rem' }}>Welcome, {user.name}!</h1>
          <p className="muted">Track shared bills and rotate chores with your roommates, all in one place.</p>
          <Link to="/create" className="btn btn-primary btn-block">Create a household</Link>
          <Link to="/join" className="btn btn-secondary btn-block">Join with an invite code</Link>
          <p className="muted" style={{ fontSize: '0.85rem' }}>
            Signed in as {user.email} · <a href="#" onClick={(e) => { e.preventDefault(); logout(); }}>Log out</a>
          </p>
        </div>
      </Card>
    </div>
  );
}