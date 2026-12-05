import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Join() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/api/households/join', { method: 'POST', body: { code } });
      await refresh();
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-page">
      <div className="brand"><FaHome /> Rent Split</div>
      <Card>
        <form className="stack" onSubmit={onSubmit}>
          <h1 style={{ fontSize: '1.4rem' }}>Join a household</h1>
          <p className="muted">Ask a roommate for their invite code.</p>
          <Field label="Invite code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="RENT-4B7Q" error={error} required />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Link to="/welcome" className="btn btn-secondary">Back</Link>
            <Button type="submit" disabled={busy}>{busy ? 'Joining…' : 'Join household'}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}