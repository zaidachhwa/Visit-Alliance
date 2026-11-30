'use client';
import { useState } from 'react';
import { Brand } from '@/components/Profile';
import { api } from '@/lib/client';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const f = new FormData(e.currentTarget);
    try {
      await api('/api/auth/login', { body: { email: f.get('email'), password: f.get('password') } });
      const next = new URLSearchParams(location.search).get('next');
      location.href = next?.startsWith('/admin') ? next : '/admin';
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form onSubmit={submit}>
        <Brand />
        <h1>Log in to the admin</h1>
        {error && <p className="alert err" role="alert">{error}</p>}
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="primary" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="muted small" style={{ margin: 0 }}>Forgot your password? Ask a Super Admin to send you a new access link.</p>
      </form>
    </div>
  );
}
