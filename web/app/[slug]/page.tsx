import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { Profile, Notice } from '@/components/Profile';
import { API_URL } from '@/lib/server';
import type { Person } from '@/lib/types';

type Result = { person?: Person; inactive?: boolean; redirect?: string } | null;

const load = cache(async (slug: string): Promise<Result> => {
  const res = await fetch(`${API_URL}/api/public/${encodeURIComponent(slug)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json();
});

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load((await params).slug.toLowerCase());
  const p = r?.person;
  if (!p) return { title: 'Alliance Group of Companies', robots: { index: false } };
  return {
    title: `${p.display_name || p.name} | Alliance Group of Companies`,
    description: [p.business_name, p.category, p.chapter].filter(Boolean).join(', ') || undefined,
    robots: { index: false }, // profiles are reached by QR code, not search
    openGraph: p.photo ? { images: [p.photo] } : undefined,
  };
}

export default async function ProfilePage({ params }: Props) {
  const { slug } = await params;
  if (slug !== slug.toLowerCase()) permanentRedirect(`/${slug.toLowerCase()}`);
  const r = await load(slug);
  if (!r) notFound();
  if (r.redirect) permanentRedirect(`/${r.redirect}`);
  if (r.inactive) {
    return <Notice title="Profile not available" body="This profile isn't available right now. Please contact Alliance Group of Companies if you were expecting to see it." />;
  }
  return <Profile person={r.person!} />;
}
