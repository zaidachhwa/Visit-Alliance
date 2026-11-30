'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, shrinkImage } from '@/lib/client';
import { Profile } from '@/components/Profile';
import { slugify, SITE_HOST, type Person } from '@/lib/types';

const EMPTY: Person = { slug: '', name: '', socials: {}, status: 'active' };
const SOCIALS = [['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['x', 'X (Twitter)'], ['youtube', 'YouTube']] as const;

export default function EditPerson() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const router = useRouter();
  const [p, setP] = useState<Person>(EMPTY);
  const [saved, setSaved] = useState<Person | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [meta, setMeta] = useState<{ groups: string[]; chapters: string[]; categories: string[] }>({ groups: [], chapters: [], categories: [] });
  const [msg, setMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [qrKey, setQrKey] = useState(0);

  useEffect(() => {
    api('/api/admin/meta').then(setMeta).catch(() => {});
    if (!isNew) api<Person>(`/api/admin/people/${id}`).then((x) => { setP(x); setSaved(x); setSlugTouched(true); }).catch((e) => setMsg({ kind: 'err', text: e.message }));
  }, [id, isNew]);

  const locked = !!saved?.qr_generated_at;
  const slugChanged = !!saved && p.slug !== saved.slug;
  const set = (k: keyof Person) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const v = e.target.value;
    setP((x) => ({ ...x, [k]: v, ...(k === 'name' && !slugTouched ? { slug: slugify(v) } : {}) }));
  };
  const setSocial = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setP((x) => ({ ...x, socials: { ...x.socials, [k]: e.target.value } }));

  async function upload(field: 'photo' | 'logo', file?: File) {
    if (!file) return;
    try {
      const { path } = await api('/api/admin/upload', { body: { dataUrl: await shrinkImage(file, field === 'photo' ? 900 : 600) } });
      setP((x) => ({ ...x, [field]: path }));
    } catch (e: any) { setMsg({ kind: 'err', text: e.message }); }
  }

  async function save(e?: React.FormEvent, confirmSlugChange = false) {
    e?.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const body = { ...p, confirmSlugChange };
      const r = isNew ? await api('/api/admin/people', { body }) : await api(`/api/admin/people/${id}`, { method: 'PUT', body });
      if (isNew) return router.replace(`/admin/people/${r.id}?created=1`);
      const fresh = await api<Person>(`/api/admin/people/${id}`);
      setP(fresh); setSaved(fresh); setQrKey((k) => k + 1);
      setMsg({ kind: 'ok', text: 'Changes saved.' });
    } catch (err: any) {
      if (err.data?.code === 'slug_locked' && confirm(`${err.message}\n\nChange the slug anyway?`)) return save(undefined, true);
      setMsg({ kind: 'err', text: err.message });
    } finally { setBusy(false); }
  }

  async function generateQr() {
    await api(`/api/admin/people/${id}/qr`, { method: 'POST' });
    const fresh = await api<Person>(`/api/admin/people/${id}`);
    setSaved(fresh); setP((x) => ({ ...x, qr_generated_at: fresh.qr_generated_at }));
  }

  async function remove() {
    const warn = locked ? 'Printed QR codes for this person will show "profile not found". Setting the status to Inactive keeps a polite page instead.\n\n' : '';
    if (!confirm(`${warn}Delete ${p.name} permanently?`)) return;
    await api(`/api/admin/people/${id}`, { method: 'DELETE' });
    router.replace('/admin');
  }

  useEffect(() => {
    if (new URLSearchParams(location.search).get('created')) setMsg({ kind: 'ok', text: 'Person added. Generate their QR code when the slug is final.' });
  }, []);

  const field = (k: keyof Person, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label>{label}<input value={(p[k] as string) || ''} onChange={set(k)} {...props} /></label>
  );

  return (
    <>
      <div className="page-head">
        <h1>{isNew ? 'Add person' : p.display_name || p.name || '…'}</h1>
        {!isNew && <a className="btn" href={`/${saved?.slug}`} target="_blank">Open profile</a>}
      </div>

      <div className="editor">
        <form className="stack" onSubmit={save}>
          {msg && <p className={`alert ${msg.kind}`} role="status">{msg.text}</p>}

          <section className="panel stack">
            <h2>Person</h2>
            <div className="grid2">
              {field('name', 'Full name', { required: true, autoFocus: isNew })}
              <label>Display name <span className="hint">Shown as the greeting, e.g. Adv. Shivani Gogale</span>
                <input value={p.display_name || ''} onChange={set('display_name')} placeholder={p.name} />
              </label>
            </div>
            <label>Profile address
              <div className="slug">
                <span>{SITE_HOST}/</span>
                <input value={p.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-label="Slug"
                  onChange={(e) => { setSlugTouched(true); setP((x) => ({ ...x, slug: e.target.value.toLowerCase() })); }} />
              </div>
              {locked && !slugChanged && <span className="hint">Locked: the QR code was generated on {saved!.qr_generated_at!.slice(0, 10)}.</span>}
              {locked && slugChanged && (
                <span className="alert warn">The QR code for /{saved!.slug} may already be printed. If you save, /{saved!.slug} will redirect to /{p.slug} permanently.</span>
              )}
              {!!saved?.old_slugs?.length && <span className="hint">Old addresses that redirect here: {saved.old_slugs.map((s) => '/' + s).join(', ')}</span>}
            </label>
            <div className="grid2">
              <label>Group<input list="groups" value={p.group_name || ''} onChange={set('group_name')} placeholder="Cross chapter" /></label>
              <label>BNI chapter<input list="chapters" value={p.chapter || ''} onChange={set('chapter')} placeholder="BNI Hira" /></label>
              <label>Status
                <select value={p.status} onChange={set('status')}>
                  <option value="active">Active: profile is visible</option>
                  <option value="inactive">Inactive: shows “profile not available”</option>
                </select>
              </label>
            </div>
            <datalist id="groups">{meta.groups.map((g) => <option key={g} value={g} />)}</datalist>
            <datalist id="chapters">{meta.chapters.map((g) => <option key={g} value={g} />)}</datalist>
            <datalist id="categories">{meta.categories.map((g) => <option key={g} value={g} />)}</datalist>
          </section>

          <section className="panel stack">
            <h2>Business</h2>
            <div className="grid2">
              {field('business_name', 'Business name')}
              {field('category', 'Category', { list: 'categories' })}
            </div>
            <label>About<textarea value={p.about || ''} onChange={set('about')} /></label>
            <div className="grid2">
              <label>Asks <span className="hint">Who they'd like to meet. One per line.</span>
                <textarea value={p.asks || ''} onChange={set('asks')} placeholder={'Corporate HRs\nDoctors'} />
              </label>
              <label>Gives <span className="hint">Who they can introduce. One per line.</span>
                <textarea value={p.gives || ''} onChange={set('gives')} placeholder={'Builders in Vapi\nMerchant bankers'} />
              </label>
            </div>
          </section>

          <section className="panel stack">
            <h2>Contact</h2>
            <div className="grid2">
              {field('phone', 'Phone', { type: 'tel', placeholder: '+91 98200 00000' })}
              <label>WhatsApp
                <input type="tel" value={p.whatsapp || ''} onChange={set('whatsapp')} placeholder="+91 98200 00000" />
                {p.phone && !p.whatsapp && <button type="button" className="link small" style={{ justifySelf: 'start' }} onClick={() => setP((x) => ({ ...x, whatsapp: x.phone }))}>Same as phone</button>}
              </label>
              {field('email', 'Email', { type: 'email' })}
              {field('website', 'Website', { placeholder: 'example.com' })}
            </div>
            <label>Address<textarea value={p.address || ''} onChange={set('address')} style={{ minHeight: 64 }} /></label>
            <div className="grid2">
              {SOCIALS.map(([k, label]) => (
                <label key={k}>{label}<input value={p.socials?.[k] || ''} onChange={setSocial(k)} placeholder="Link or @handle" /></label>
              ))}
            </div>
          </section>

          <section className="panel stack">
            <h2>Photo and logo</h2>
            <div className="grid2">
              {(['photo', 'logo'] as const).map((f) => (
                <div key={f} className="stack" style={{ gap: 8 }}>
                  <strong className="small">{f === 'photo' ? 'Photo' : 'Logo'}</strong>
                  <div className="uploader">
                    {p[f] && <img src={p[f]!} alt="" style={f === 'logo' ? { objectFit: 'contain' } : undefined} />}
                    <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={`Upload ${f}`} onChange={(e) => upload(f, e.target.files?.[0])} />
                  </div>
                  {p[f] && <button type="button" className="link small" style={{ justifySelf: 'start' }} onClick={() => setP((x) => ({ ...x, [f]: null }))}>Remove {f}</button>}
                </div>
              ))}
            </div>
          </section>

          {!isNew && saved && (
            <section className="panel stack">
              <h2>QR code</h2>
              {locked ? (
                <div className="qr-box">
                  <img key={qrKey} src={`/api/admin/qr/${saved.slug}.svg?v=${qrKey}`} alt={`QR code for ${SITE_HOST}/${saved.slug}`} />
                  <div className="stack" style={{ gap: 8 }}>
                    <span className="small muted">Opens {SITE_HOST}/{saved.slug}</span>
                    <div className="row">
                      <a className="btn" href={`/api/admin/qr/${saved.slug}.png?download=1`}>Download PNG</a>
                      <a className="btn" href={`/api/admin/qr/${saved.slug}.svg?download=1`}>Download SVG</a>
                      <a className="btn" href={`/admin/qr/print?ids=${saved.id}`}>Print</a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="row">
                  <button type="button" onClick={generateQr} disabled={slugChanged}>Generate QR code</button>
                  <span className="small muted">{slugChanged ? 'Save the new slug first.' : 'This locks the profile address so printed codes keep working.'}</span>
                </div>
              )}
            </section>
          )}

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <button className="primary" disabled={busy}>{isNew ? 'Add person' : 'Save changes'}</button>
              <button type="button" onClick={() => router.push('/admin')}>Back to people</button>
            </div>
            {!isNew && <button type="button" className="danger" onClick={remove}>Delete person</button>}
          </div>
          {saved?.created_at && (
            <p className="small muted">Added {saved.created_at.slice(0, 10)}{saved.created_by_email ? ` by ${saved.created_by_email}` : ''}.</p>
          )}
        </form>

        <aside aria-label="Live preview">
          <p className="small muted" style={{ margin: '0 0 8px' }}>Live preview</p>
          <div className="phone"><Profile person={{ ...p, website: p.website && !/^https?:/.test(p.website) ? `https://${p.website}` : p.website }} preview /></div>
        </aside>
      </div>
    </>
  );
}
