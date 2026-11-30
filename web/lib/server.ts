import { cookies } from 'next/headers';

export const API_URL = process.env.API_URL || 'http://127.0.0.1:4000';

/** Server-side call to the Express API, forwarding the admin's session cookie. */
export async function apiServer(path: string) {
  const sid = (await cookies()).get('sid')?.value;
  return fetch(`${API_URL}${path}`, { cache: 'no-store', headers: sid ? { cookie: `sid=${sid}` } : {} });
}
