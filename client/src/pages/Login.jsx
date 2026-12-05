import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Login() {
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

  if (user) return <Navigate to="/" replace />; // already logged in

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await register(name, email, password);
      else await login(email, password);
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
          <h1 style={{ fontSize: '1.4rem' }}>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          {isRegister && (
            <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
          )}
          <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@illinois.edu" required />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint={isRegister ? 'At least 8 characters' : undefined}
            required
          />
          {error && <p className="money-neg" role="alert">{error}</p>}
          <Button type="submit" block disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
          </Button>
          <p className="muted" style={{ textAlign: 'center', fontSize: '0.9rem' }}>
            {isRegister ? 'Already have an account?' : 'New to Rent Split?'}{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); setError(''); setMode(isRegister ? 'login' : 'register'); }}>
              {isRegister ? 'Log in' : 'Create an account'}
            </a>
          </p>
        </form>
      </Card>
    </div>
  );
}