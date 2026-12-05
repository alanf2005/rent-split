import { useState } from 'react';
import { FaHome } from 'react-icons/fa';
import Card from '../components/Card.jsx';
import Field from '../components/Field.jsx';
import Button from '../components/Button.jsx';

export default function Login() {
  const [mode, setMode] = useState('login');
  const isRegister = mode === 'register';

  return (
    <div className="center-page">
      <div className="brand"><FaHome /> Rent Split</div>
      <Card>
        <form className="stack" onSubmit={(e) => e.preventDefault()}>
          <h1 style={{ fontSize: '1.4rem' }}>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          {isRegister && <Field label="Name" placeholder="Your name" />}
          <Field label="Email" type="email" placeholder="you@illinois.edu" />
          <Field label="Password" type="password" />
          <Button type="submit" block>{isRegister ? 'Sign up' : 'Log in'}</Button>
          <p className="muted" style={{ textAlign: 'center', fontSize: '0.9rem' }}>
            {isRegister ? 'Already have an account?' : 'New to Rent Split?'}{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); setMode(isRegister ? 'login' : 'register'); }}>
              {isRegister ? 'Log in' : 'Create an account'}
            </a>
          </p>
        </form>
      </Card>
    </div>
  );
}