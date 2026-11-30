'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Brand } from '@/components/Profile';

export function AdminNav({ email, isSuper }: { email: string; isSuper: boolean }) {
  const path = usePathname();
  const items = [
    ['/admin', 'People'],
    ['/admin/import', 'Import'],
    ['/admin/events', 'Events'],
    ...(isSuper ? [['/admin/users', 'Admins']] : []),
  ];
  const current = (href: string) => (href === '/admin' ? path === '/admin' || path.startsWith('/admin/people') : path.startsWith(href));
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    location.href = '/login';
  }
  return (
    <header className="topbar">
      <Brand />
      <nav aria-label="Admin">
        {items.map(([href, label]) => (
          <Link key={href} href={href} aria-current={current(href) ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
      <div className="me"><span>{email}</span><button onClick={logout}>Log out</button></div>
    </header>
  );
}
