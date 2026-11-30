'use client';
import { useEffect, useState } from 'react';
import { Brand } from '@/components/Profile';
import { api } from '@/lib/client';

export default function SetPassword() {
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(location.search).get('token') || '';
    setToken(t);
    api(`/api/auth/setup/${encodeURIComponent(t)}`).then((r) => setEmail(r.email)).catch((e) => setError(e.message));
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get('password') !== f.get('confirm')) return setError('The two passwords are different.');
    setBusy(true);
    try {
      await api('/api/auth/setup', { body: { token, password: f.get('password') } });
      location.href = '/admin';
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form onSubmit={submit}>
        <Brand />
        <h1>Set your password</h1>
        {email && <p className="muted" style={{ margin: 0 }}>For {email}</p>}
        {error && <p className="alert err" role="alert">{error}</p>}
        <label>New password <span className="hint">At least 10 characters</span>
          <input name="password" type="password" autoComplete="new-password" minLength={10} required />
        </label>
        <label>Type it again<input name="confirm" type="password" autoComplete="new-password" required /></label>
        <button className="primary" disabled={busy || !email}>Save password and log in</button>
      </form>
    </div>
  );
}
