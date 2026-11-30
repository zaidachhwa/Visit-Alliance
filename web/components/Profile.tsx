import Image from 'next/image';
import type { Person } from '@/lib/types';
import { Icon } from './Icon';

const SOCIAL_LABELS = { linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook', x: 'X', youtube: 'YouTube' } as const;

const telHref = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`;
// ponytail: a bare 10-digit number is treated as Indian (+91). Store numbers with a country code to avoid this.
const waHref = (n: string) => {
  const d = n.replace(/\D/g, '');
  return `https://wa.me/${d.length === 10 ? '91' + d : d}`;
};
const bareUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function Brand({ height = 40 }: { height?: number }) {
  return (
    <Image className="brand" src="/alliance-logo.png" alt="Alliance Group of Companies" width={914} height={261}
      style={{ height, width: 'auto' }} priority />
  );
}

/** White strip with the logo and its orange, green and blue rule, above the navy band. */
function BrandBar() {
  return <div className="brandbar"><Brand /></div>;
}

/** The public profile. `preview` disables links so admins can click around the live preview safely. */
export function Profile({ person: p, preview = false }: { person: Person; preview?: boolean }) {
  const name = p.display_name || p.name || 'New person';
  const actions = [
    p.phone && { label: 'Call', icon: 'phone', href: telHref(p.phone) },
    p.whatsapp && { label: 'WhatsApp', icon: 'chat', href: waHref(p.whatsapp) },
    p.email && { label: 'Email', icon: 'mail', href: `mailto:${p.email}` },
    p.website && { label: 'Website', icon: 'globe', href: p.website },
  ].filter(Boolean) as { label: string; icon: string; href: string }[];
  const socials = Object.entries(p.socials || {}).filter(([, v]) => v) as [keyof typeof SOCIAL_LABELS, string][];
  const ext = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});
  const link = (href: string) => (preview ? undefined : href);

  return (
    <div className={`profile${preview ? ' is-preview' : ''}`}>
      <BrandBar />
      <header className={`band${p.photo ? " has-photo" : ""}`}>
        <p className="welcome">Welcome,</p>
        <h1 className="who">{name}</h1>
        {(p.chapter || p.group_name) && (
          <p className="affil">
            {p.chapter && <span>{p.chapter}</span>}
            {p.group_name && <span>{p.group_name}</span>}
          </p>
        )}
      </header>

      <main className="card" data-enter>
        {(p.photo || p.logo) && (
          <div className="faces">
            {p.photo && <img className="photo" src={p.photo} alt={`Photo of ${p.name}`} />}
            {p.logo && <img className={`logo${p.photo ? " on-photo" : ""}`} src={p.logo} alt={p.business_name ? `${p.business_name} logo` : 'Business logo'} />}
          </div>
        )}

        {(p.business_name || p.category) && (
          <div className="biz">
            {p.business_name && <h2>{p.business_name}</h2>}
            {p.category && <p>{p.category}</p>}
          </div>
        )}

        {actions.length > 0 && (
          <nav className="actions" aria-label="Contact">
            {actions.map((a) => (
              <a key={a.label} href={link(a.href)} {...ext(a.href)}>
                <Icon name={a.icon} size={22} />
                <span>{a.label}</span>
              </a>
            ))}
          </nav>
        )}

        <a className="save" href={link(`/api/public/${p.slug}/vcard`)} download={`${p.slug}.vcf`}>
          <Icon name="download" /> Save contact
        </a>

        <dl className="details">
          {p.phone && <div><dt>Phone</dt><dd><a href={link(telHref(p.phone))}>{p.phone}</a></dd></div>}
          {p.whatsapp && p.whatsapp !== p.phone && <div><dt>WhatsApp</dt><dd><a href={link(waHref(p.whatsapp))} {...ext('http')}>{p.whatsapp}</a></dd></div>}
          {p.email && <div><dt>Email</dt><dd><a href={link(`mailto:${p.email}`)}>{p.email}</a></dd></div>}
          {p.website && <div><dt>Website</dt><dd><a href={link(p.website)} {...ext(p.website)}>{bareUrl(p.website)}</a></dd></div>}
          {p.address && <div><dt>Address</dt><dd>{p.address}</dd></div>}
        </dl>

        {p.about && (
          <section className="about">
            <h2>About {p.business_name || p.name}</h2>
            <p>{p.about}</p>
          </section>
        )}

        <List title="Who I'd like to meet" items={p.asks} />
        <List title="Who I can introduce you to" items={p.gives} />

        {socials.length > 0 && (
          <ul className="socials">
            {socials.map(([k, v]) => (
              <li key={k}><a href={link(v)} {...ext(v)}><Icon name="link" size={16} /> {SOCIAL_LABELS[k] || k}</a></li>
            ))}
          </ul>
        )}
      </main>
      <footer className="foot">Alliance Group of Companies</footer>
    </div>
  );
}

/** Asks / Gives, stored one per line. Renders nothing when empty. */
function List({ title, items }: { title: string; items?: string | null }) {
  // Strips leading bullets or numbering people paste in ("- ", "1.", "2)", "●").
  const lines = (items || '').split('\n').map((l) => l.replace(/^\s*(?:[-*•●]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  if (!lines.length) return null;
  return (
    <section className="about">
      <h2>{title}</h2>
      <ul className="list">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </section>
  );
}

/** Shown for inactive profiles and unknown slugs. */
export function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="profile">
      <BrandBar />
      <header className="band band-short">
        <h1 className="who who-small">{title}</h1>
      </header>
      <main className="card" data-enter>
        <p className="notice">{body}</p>
      </main>
    </div>
  );
}
