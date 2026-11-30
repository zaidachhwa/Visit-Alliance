import { redirect } from 'next/navigation';
import { apiServer } from '@/lib/server';
import { AdminNav } from './nav';

export const metadata = { title: 'Admin | Alliance Group of Companies', robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const res = await apiServer('/api/auth/me');
  if (!res.ok) redirect('/login');
  const me = await res.json();
  return (
    <div className="admin">
      <AdminNav email={me.email} isSuper={me.role === 'super_admin'} />
      <div className="page">{children}</div>
    </div>
  );
}
