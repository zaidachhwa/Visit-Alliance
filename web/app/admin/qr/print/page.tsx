import { apiServer } from '@/lib/server';
import { PrintButton } from './print-button';

type P = { id: number; slug: string; name: string; display_name: string | null; group_name: string | null; chapter: string | null };

export default async function PrintSheet({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const ids = new Set(((await searchParams).ids || '').split(',').map(Number).filter(Boolean));
  const all: P[] = await (await apiServer('/api/admin/people')).json();
  const people = all.filter((p) => ids.has(p.id));

  return (
    <>
      <div className="page-head no-print">
        <h1>QR sheet: {people.length} {people.length === 1 ? 'person' : 'people'}</h1>
        <PrintButton disabled={!people.length} />
      </div>
      {!people.length && <p className="alert warn">No one selected. Select people on the People page first.</p>}
      <div className="sheet">
        {people.map((p) => (
          <figure key={p.id}>
            <img src={`/api/admin/qr/${p.slug}.svg`} alt={`QR code for ${p.name}`} />
            <strong>{p.display_name || p.name}</strong>
            {p.group_name && <span>{p.group_name}</span>}
            {p.chapter && <span>{p.chapter}</span>}
          </figure>
        ))}
      </div>
    </>
  );
}
