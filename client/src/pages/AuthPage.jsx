import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      signIn(await api(`/auth/${mode}`, { method: 'POST', body: form }));
      navigate('/');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>{isRegister ? 'Create an account' : 'Log in'}</h1>
      {error && <p className="error">{error}</p>}
      {isRegister && (
        <label>Name<input name="name" value={form.name} onChange={change} required /></label>
      )}
      <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
      <label>
        Password
        <input name="password" type="password" value={form.password} onChange={change}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          minLength={isRegister ? 8 : undefined} required />
      </label>
      {isRegister && (
        <label>
          I am a
          <select name="role" value={form.role} onChange={change}>
            <option value="student">Student</option>
            <option value="organiser">Organiser</option>
          </select>
        </label>
      )}
      <button type="submit" disabled={busy}>{isRegister ? 'Register' : 'Log in'}</button>
      <p>
        {isRegister ? <Link to="/login">I already have an account</Link> : <Link to="/register">Create an account</Link>}
      </p>
    </form>
  );
}
