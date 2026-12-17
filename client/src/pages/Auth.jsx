import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { errMsg } from '../api.js';

const PROFESSIONS = ['Web Developer', 'Graphic Designer', 'Digital Marketer', 'Content Writer', 'Independent Consultant', 'Other'];

export default function Auth({ mode }) {
  const { login, register } = useAuth();
  const isReg = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '', profession: PROFESSIONS[0] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isReg) await register(form);
      else await login(form.email, form.password);
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-hero">
        <div className="brand big"><span className="logo">F</span> FreelanceFlow </div>
        <h2>Run your whole freelance business from one place.</h2>
        <ul>
          <li>Clients, projects, deadlines</li>
          <li>Quotations and invoices in minutes</li>
          <li>AI that writes proposals, emails and timelines</li>
        </ul>
      </div>
      <form className="auth-card" onSubmit={submit}>
        <h1>{isReg ? 'Create your account' : 'Welcome back'}</h1>
        {error && <div className="alert error">{error}</div>}
        {isReg && (
          <>
            <label className="field"><span>Full name</span><input required value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label className="field"><span>I work as</span>
              <select value={form.profession} onChange={set('profession')}>{PROFESSIONS.map((p) => <option key={p}>{p}</option>)}</select>
            </label>
          </>
        )}
        <label className="field"><span>Email</span><input type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label className="field"><span>Password</span>
          <input type="password" required minLength={8} value={form.password} onChange={set('password')} autoComplete={isReg ? 'new-password' : 'current-password'} />
          {isReg && <small className="muted">At least 8 characters</small>}
        </label>
        <button className="btn primary block" disabled={busy}>{busy ? 'Please wait...' : isReg ? 'Sign up free' : 'Log in'}</button>
        <p className="muted center">
          {isReg ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create a free account</Link></>}
        </p>
      </form>
    </div>
  );
}
