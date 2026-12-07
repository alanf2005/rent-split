// Person 2 · task 17: dashboard balance card.
// Fetches GET /api/balances and shows the net amount + one line per roommate.
// Dashboard.jsx (Person 3) already wraps this in <Card title="Your balance">.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../Button.jsx';
import { api } from '../../api.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import BalanceLines from './BalanceLines.jsx';
import './expenses.css';

export default function BalanceCard() {
  const { members } = useAuth();
  const navigate = useNavigate();
  const [balances, setBalances] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/balances')
      .then((b) => setBalances(b.you))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!balances) return <p className="muted">Loading…</p>;

  return (
    <div>
      {balances.toConfirm > 0 && (
        <Link to="/expenses" className="notice-link">
          {balances.toConfirm === 1 ? '1 payment needs' : `${balances.toConfirm} payments need`} your confirmation →
        </Link>
      )}
      <BalanceLines balances={balances} members={members} />
      <div className="balance-actions">
        <Button size="sm" onClick={() => navigate('/expenses?add=1')}>+ Add expense</Button>
        <Button size="sm" variant="secondary" onClick={() => navigate('/expenses')}>View expenses</Button>
      </div>
    </div>
  );
}
