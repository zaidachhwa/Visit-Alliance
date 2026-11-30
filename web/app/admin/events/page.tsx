'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

type Ev = { id: number; name: string; date: string | null; people: number };

export default function Events() {
  const [events, setEvents] = useState<Ev[] | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => { api<Ev[]>('/api/admin/events').then(setEvents).catch((e) => setError(e.message)); }, []);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const { id } = await api('/api/admin/events', { body: { name: f.get('name'), date: f.get('date') } });
      router.push(`/admin/events/${id}`);
    } catch (err: any) { setError(err.message); }
  }

  return (
    <>
      <div className="page-head"><h1>Events</h1></div>
      {error && <p className="alert err">{error}</p>}
      <form className="panel stack" onSubmit={create}>
        <h2>New event</h2>
        <div className="grid2">
          <label>Name<input name="name" required placeholder="Office visit - 30 Nov 2026" /></label>
          <label>Date<input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></label>
        </div>
        <div><button className="primary">Create event and pick people</button></div>
      </form>
      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table>
          <thead><tr><th>Event</th><th>Date</th><th>People</th></tr></thead>
          <tbody>
            {events?.map((e) => (
              <tr key={e.id}><td><Link href={`/admin/events/${e.id}`}><strong>{e.name}</strong></Link></td><td>{e.date}</td><td>{e.people}</td></tr>
            ))}
            {events?.length === 0 && <tr><td colSpan={3} className="muted">No events yet. Create one to tag people for a visit.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
