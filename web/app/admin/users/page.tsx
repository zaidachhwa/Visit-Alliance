'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

type A = { id: number; email: string; name: string | null; role: string; active: number; pending: number; created_at: string };

function LinkBox({ link, onClose }: { link: string; onClose: () => void }) {
  return (
    <div className="alert ok stack" style={{ gap: 8 }}>
      <span>Send this link to the admin by WhatsApp or email. It works once and expires in 7 days.</span>
      <div className="copy-link">
        <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Access link" />
        <button type="button" onClick={() => navigator.clipboard.writeText(link)}>Copy link</button>
        <button type="button" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

export default function Users() {
  const [admins, setAdmins] = useState<A[]>([]);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const load = () => api<A[]>('/api/admin/users').then(setAdmins).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = (fn: () => Promise<any>) => async () => {
    setError('');
    try { const r = await fn(); if (r?.link) setLink(r.link); load(); } catch (e: any) { setError(e.message); }
  };

  async function invite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    await run(() => api('/api/admin/users', { body: { email: f.get('email'), name: f.get('name'), role: f.get('role') } }))();
    form.reset();
  }

  return (
    <>
      <div className="page-head"><h1>Admins</h1></div>
      {error && <p className="alert err">{error}</p>}
      {link && <LinkBox link={link} onClose={() => setLink('')} />}

      <form className="panel stack" onSubmit={invite} style={{ marginTop: link ? 16 : 0 }}>
        <h2>Invite an admin</h2>
        <div className="grid2">
          <label>Email<input name="email" type="email" required /></label>
          <label>Name<input name="name" /></label>
          <label>Role
            <select name="role">
              <option value="admin">Admin: manages people and QR codes</option>
              <option value="super_admin">Super Admin: also manages admins</option>
            </select>
          </label>
        </div>
        <div><button className="primary">Create access link</button></div>
      </form>

      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table>
          <thead><tr><th>Admin</th><th>Role</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id}>
                <td><strong>{a.name || a.email}</strong><div className="muted small">{a.email}</div></td>
                <td>{a.role === 'super_admin' ? 'Super Admin' : 'Admin'}</td>
                <td>{!a.active ? <span className="tag off">Deactivated</span> : a.pending ? <span className="tag">Link not used yet</span> : <span className="tag on">Active</span>}</td>
                <td>
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <button onClick={run(() => api(`/api/admin/users/${a.id}/reset`, { method: 'POST' }))}>Reset access</button>
                    <button onClick={run(() => api(`/api/admin/users/${a.id}`, { method: 'PATCH', body: { role: a.role === 'admin' ? 'super_admin' : 'admin' } }))}>
                      {a.role === 'admin' ? 'Make Super Admin' : 'Make Admin'}
                    </button>
                    <button className={a.active ? 'danger' : ''} onClick={run(() => api(`/api/admin/users/${a.id}`, { method: 'PATCH', body: { active: !a.active } }))}>
                      {a.active ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">Reset access logs the admin out everywhere and creates a new link for them to set a password.</p>
    </>
  );
}
