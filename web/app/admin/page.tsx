'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client';

type Row = {
  id: number; slug: string; name: string; display_name: string | null; group_name: string | null; chapter: string | null;
  business_name: string | null; category: string | null; phone: string | null; status: string; qr_generated_at: string | null; photo: string | null;
};

const uniq = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort();

export default function People() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [chapter, setChapter] = useState('');
  const [status, setStatus] = useState('');
  const [picked, setPicked] = useState<Set<number>>(new Set());

  useEffect(() => { api<Row[]>('/api/admin/people').then(setRows).catch((e) => setError(e.message)); }, []);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows || []).filter((r) =>
      (!group || r.group_name === group) && (!chapter || r.chapter === chapter) && (!status || r.status === status) &&
      (!needle || [r.name, r.display_name, r.slug, r.business_name, r.category, r.phone].some((v) => v?.toLowerCase().includes(needle))));
  }, [rows, q, group, chapter, status]);

  const allPicked = shown.length > 0 && shown.every((r) => picked.has(r.id));
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(shown.map((r) => r.id)));
  const toggle = (id: number) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const ids = [...picked].join(',');

  return (
    <>
      <div className="page-head">
        <h1>People</h1>
        <div className="row">
          <Link className="btn" href="/admin/import">Import from file</Link>
          <Link className="btn primary" href="/admin/people/new">Add person</Link>
        </div>
      </div>
      {error && <p className="alert err">{error}</p>}

      <div className="filters">
        <input type="search" placeholder="Search name, business, phone or slug" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" />
        <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Group">
          <option value="">All groups</option>
          {uniq((rows || []).map((r) => r.group_name)).map((g) => <option key={g}>{g}</option>)}
        </select>
        <select value={chapter} onChange={(e) => setChapter(e.target.value)} aria-label="Chapter">
          <option value="">All chapters</option>
          {uniq((rows || []).map((r) => r.chapter)).map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">Active and inactive</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="toolbar">
        {picked.size > 0 ? (
          <>
            <strong>{picked.size} selected</strong>
            <a className="btn" href={`/api/admin/qr-zip?ids=${ids}`}>Download QR codes (ZIP)</a>
            <Link className="btn" href={`/admin/qr/print?ids=${ids}`}>Print QR sheet</Link>
            <button className="link" onClick={() => setPicked(new Set())}>Clear selection</button>
          </>
        ) : (
          <span className="muted small">{rows ? `${shown.length} of ${rows.length} people` : 'Loading…'} · Select people to download or print their QR codes.</span>
        )}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" checked={allPicked} onChange={toggleAll} aria-label="Select all shown" /></th>
              <th></th><th>Name</th><th>Business</th><th>Group</th><th>Chapter</th><th>Status</th><th>QR code</th><th>Profile</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td><input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} /></td>
                <td>{r.photo ? <img className="thumb" src={r.photo} alt="" /> : <span className="thumb" style={{ display: 'block' }} />}</td>
                <td><Link href={`/admin/people/${r.id}`}><strong>{r.display_name || r.name}</strong></Link></td>
                <td>{r.business_name}<div className="muted small">{r.category}</div></td>
                <td>{r.group_name}</td>
                <td>{r.chapter}</td>
                <td><span className={`tag ${r.status === 'active' ? 'on' : 'off'}`}>{r.status === 'active' ? 'Active' : 'Inactive'}</span></td>
                <td>{r.qr_generated_at ? <span className="tag">Generated</span> : <span className="muted small">Not yet</span>}</td>
                <td><a href={`/${r.slug}`} target="_blank" className="small">/{r.slug}</a></td>
              </tr>
            ))}
            {rows && shown.length === 0 && (
              <tr><td colSpan={9} className="muted">{rows.length ? 'No one matches these filters.' : 'No people yet. Add someone or import a file to start.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
