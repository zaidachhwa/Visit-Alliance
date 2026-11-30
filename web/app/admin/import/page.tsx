'use client';
import Link from 'next/link';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { api } from '@/lib/client';

const TARGETS = [
  ['name', 'Full name', ['name', 'full name', 'member name']],
  ['display_name', 'Display name', ['display name', 'display_name', 'title name']],
  ['slug', 'Slug', ['slug', 'url', 'profile url']],
  ['group_name', 'Group', ['group', 'group_name', 'group name']],
  ['chapter', 'BNI chapter', ['chapter', 'bni chapter']],
  ['business_name', 'Business name', ['business', 'business name', 'business_name', 'company', 'firm']],
  ['category', 'Category', ['category', 'profession', 'industry']],
  ['phone', 'Phone', ['phone', 'mobile', 'contact', 'phone number', 'mobile number']],
  ['whatsapp', 'WhatsApp', ['whatsapp', 'whatsapp number']],
  ['email', 'Email', ['email', 'e-mail', 'email id', 'mail']],
  ['website', 'Website', ['website', 'web', 'site']],
  ['address', 'Address', ['address', 'office address']],
  ['about', 'About', ['about', 'description', 'bio']],
  ['asks', 'Asks (one per line)', ['asks', 'ask', 'my asks']],
  ['gives', 'Gives (one per line)', ['gives', 'give', 'my gives']],
  ['status', 'Status', ['status']],
  ['socials.linkedin', 'LinkedIn', ['linkedin']],
  ['socials.instagram', 'Instagram', ['instagram']],
  ['socials.facebook', 'Facebook', ['facebook']],
  ['socials.x', 'X (Twitter)', ['x', 'twitter']],
  ['socials.youtube', 'YouTube', ['youtube']],
] as const;

type Result = { slug: string; name: string; error: string | null };

export default function Import() {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [map, setMap] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ results: Result[]; errors: number } | null>(null);
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function read(file?: File) {
    if (!file) return;
    setPreview(null); setMsg(null);
    try {
      const wb = XLSX.read(await file.arrayBuffer());
      const data = XLSX.utils.sheet_to_json<Record<string, string>>(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
      if (!data.length) throw new Error('The first sheet has no rows.');
      const hs = Object.keys(data[0]);
      const guess: Record<string, string> = {};
      for (const [key, , aliases] of TARGETS) {
        const hit = hs.find((h) => (aliases as readonly string[]).includes(h.trim().toLowerCase()));
        if (hit) guess[key] = hit;
      }
      setRows(data); setHeaders(hs); setMap(guess);
    } catch (e: any) { setMsg({ kind: 'err', text: `Could not read that file: ${e.message}` }); }
  }

  const mapped = () => rows.map((r) => {
    const out: Record<string, any> = { socials: {} };
    for (const [key, src] of Object.entries(map)) {
      if (!src) continue;
      if (key.startsWith('socials.')) out.socials[key.slice(8)] = r[src];
      else out[key] = r[src];
    }
    if (out.status) out.status = /^(inactive|no|0|false)$/i.test(String(out.status).trim()) ? 'inactive' : 'active';
    return out;
  });

  async function check() {
    setBusy(true); setMsg(null);
    try { setPreview(await api('/api/admin/people/import', { body: { rows: mapped(), dryRun: true } })); }
    catch (e: any) { setMsg({ kind: 'err', text: e.message }); }
    finally { setBusy(false); }
  }

  async function save() {
    setBusy(true);
    try {
      const r = await api('/api/admin/people/import', { body: { rows: mapped() } });
      setMsg({ kind: 'ok', text: `Imported ${r.imported} people.` });
      setRows([]); setPreview(null);
    } catch (e: any) {
      if (e.data?.results) setPreview(e.data);
      setMsg({ kind: 'err', text: e.message });
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="page-head"><h1>Import people</h1></div>
      {msg && <p className={`alert ${msg.kind}`} role="status">{msg.text} {msg.kind === 'ok' && <Link href="/admin">See people</Link>}</p>}

      <section className="panel stack">
        <h2>Choose a file</h2>
        <p className="muted small" style={{ margin: 0 }}>A CSV or Excel file with one person per row and column names in the first row. <a href="/import-template.csv" download>Download a template</a>.</p>
        <input type="file" accept=".csv,.xlsx,.xls" onChange={(e) => read(e.target.files?.[0])} aria-label="Spreadsheet file" />
      </section>

      {rows.length > 0 && (
        <section className="panel stack">
          <h2>Match the columns</h2>
          <p className="muted small" style={{ margin: 0 }}>{rows.length} rows found. Pick which column fills each field. Leave a field on “Skip” if the file doesn't have it. An empty slug is made from the name.</p>
          <div className="grid2">
            {TARGETS.map(([key, label]) => (
              <label key={key}>{label}{key === 'name' && ' (required)'}
                <select value={map[key] || ''} onChange={(e) => { setMap((m) => ({ ...m, [key]: e.target.value })); setPreview(null); }}>
                  <option value="">Skip</option>
                  {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </label>
            ))}
          </div>
          <div><button className="primary" onClick={check} disabled={busy || !map.name}>Check {rows.length} rows</button></div>
        </section>
      )}

      {preview && (
        <section className="panel stack">
          <h2>Preview</h2>
          {preview.errors > 0
            ? <p className="alert err" style={{ margin: 0 }}>{preview.errors} rows need fixing. Correct them in the file and choose it again, or change the column matching. Nothing has been saved.</p>
            : <p className="alert ok" style={{ margin: 0 }}>All {preview.results.length} rows are ready to import.</p>}
          <div className="table-wrap">
            <table>
              <thead><tr><th>Row</th><th>Name</th><th>Profile address</th><th>Result</th></tr></thead>
              <tbody>
                {preview.results.map((r, i) => (
                  <tr key={i}>
                    <td>{i + 2}</td><td>{r.name}</td><td>/{r.slug}</td>
                    <td>{r.error ? <span className="danger">{r.error}</span> : <span className="tag on">Ready</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div><button className="primary" onClick={save} disabled={busy || preview.errors > 0}>Import {preview.results.length} people</button></div>
        </section>
      )}
    </>
  );
}
