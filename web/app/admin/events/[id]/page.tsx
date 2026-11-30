'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/client';

type P = { id: number; name: string; display_name: string | null; chapter: string | null; group_name: string | null; business_name: string | null };

export default function EventEdit() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [people, setPeople] = useState<P[]>([]);
  const [q, setQ] = useState('');
  const [onlyPicked, setOnlyPicked] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    api(`/api/admin/events/${id}`).then((e) => { setName(e.name); setDate(e.date || ''); setPicked(new Set(e.personIds)); })
      .catch((e) => setMsg({ kind: 'err', text: e.message }));
    api<P[]>('/api/admin/people').then(setPeople);
  }, [id]);

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return people.filter((p) => (!onlyPicked || picked.has(p.id)) &&
      (!n || [p.name, p.display_name, p.chapter, p.group_name, p.business_name].some((v) => v?.toLowerCase().includes(n))));
  }, [people, q, onlyPicked, picked]);

  const toggle = (pid: number) => { setDirty(true); setPicked((s) => { const n = new Set(s); n.has(pid) ? n.delete(pid) : n.add(pid); return n; }); };
  const ids = [...picked].join(',');

  async function save() {
    try {
      await api(`/api/admin/events/${id}`, { method: 'PUT', body: { name, date, personIds: [...picked] } });
      setDirty(false);
      setMsg({ kind: 'ok', text: 'Event saved.' });
    } catch (e: any) { setMsg({ kind: 'err', text: e.message }); }
  }
  async function remove() {
    if (!confirm(`Delete the event "${name}"? The people stay; only the event is removed.`)) return;
    await api(`/api/admin/events/${id}`, { method: 'DELETE' });
    router.replace('/admin/events');
  }

  return (
    <>
      <div className="page-head">
        <h1>{name || 'Event'}</h1>
        <div className="row">
          <a className="btn" href={`/api/admin/events/${id}/export.csv`}>Export CSV</a>
          <a className="btn" href={picked.size ? `/api/admin/qr-zip?ids=${ids}` : undefined} aria-disabled={!picked.size}>QR codes (ZIP)</a>
          <Link className="btn" href={`/admin/qr/print?ids=${ids}`}>Print QR sheet</Link>
        </div>
      </div>
      {dirty && <p className="alert warn">Save the event before exporting, so the export matches what you picked.</p>}
      {msg && <p className={`alert ${msg.kind}`} role="status">{msg.text}</p>}

      <section className="panel stack">
        <div className="grid2">
          <label>Name<input value={name} onChange={(e) => { setName(e.target.value); setDirty(true); }} /></label>
          <label>Date<input type="date" value={date} onChange={(e) => { setDate(e.target.value); setDirty(true); }} /></label>
        </div>
      </section>

      <section className="panel stack">
        <h2>{picked.size} people in this event</h2>
        <div className="row">
          <input type="search" placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 360 }} aria-label="Search people" />
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={onlyPicked} onChange={(e) => setOnlyPicked(e.target.checked)} /> Show only people in the event</label>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th></th><th>Name</th><th>Business</th><th>Chapter</th><th>Group</th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} onClick={() => toggle(p.id)} style={{ cursor: 'pointer' }}>
                  <td><input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} onClick={(e) => e.stopPropagation()} aria-label={`Include ${p.name}`} /></td>
                  <td>{p.display_name || p.name}</td><td>{p.business_name}</td><td>{p.chapter}</td><td>{p.group_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
        <button className="primary" onClick={save}>Save event</button>
        <button className="danger" onClick={remove}>Delete event</button>
      </div>
    </>
  );
}
