import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function CreateHousehold() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null); // household after step 1
  const [copied, setCopied] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { household } = await api('/api/households', { method: 'POST', body: { name, address } });
      setCreated(household);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(created.inviteCode);
    setCopied(true);
  };

  const finish = async () => {
    await refresh();
    navigate('/');
  };

  return (
    <div className="center-page">
      <div className="brand"><FaHome /> Rent Split</div>
      <p className="muted" style={{ marginBottom: 12 }}>Step {created ? 2 : 1} of 2</p>
      <Card>
        {!created ? (
          <form className="stack" onSubmit={onSubmit}>
            <h1 style={{ fontSize: '1.4rem' }}>Name your household</h1>
            <p className="muted">Roommates will see this name when they join.</p>
            <Field label="Household name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Apt 4B" required />
            <Field label="Address (optional)" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="1010 W Green St, Urbana, IL" />
            {error && <p className="money-neg" role="alert">{error}</p>}
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <Link to="/welcome" className="btn btn-secondary">Back</Link>
              <Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Next: Invite roommates →'}</Button>
            </div>
          </form>
        ) : (
          <div className="stack">
            <h1 style={{ fontSize: '1.4rem' }}>{created.name} is ready!</h1>
            <p className="muted">Share this code with your roommates. They enter it on “Join with an invite code.”</p>
            <div className="row" style={{ justifyContent: 'space-between', background: 'var(--teal-light)', padding: '12px 16px', borderRadius: 8 }}>
              <strong style={{ fontSize: '1.4rem', color: 'var(--teal)', letterSpacing: '0.05em' }}>{created.inviteCode}</strong>
              <Button variant="ghost" size="sm" onClick={copyCode}>{copied ? 'Copied!' : 'Copy'}</Button>
            </div>
            <Button block onClick={finish}>Go to dashboard →</Button>
          </div>
        )}
      </Card>
    </div>
  );
}