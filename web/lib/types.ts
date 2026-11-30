export type Socials = Partial<Record<'linkedin' | 'instagram' | 'facebook' | 'x' | 'youtube', string>>;

export type Person = {
  id?: number;
  slug: string;
  name: string;
  display_name?: string | null;
  group_name?: string | null;
  chapter?: string | null;
  business_name?: string | null;
  category?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  website?: string | null;
  address?: string | null;
  socials: Socials;
  about?: string | null;
  asks?: string | null;   // one per line
  gives?: string | null;  // one per line
  photo?: string | null;
  logo?: string | null;
  status?: 'active' | 'inactive';
  qr_generated_at?: string | null;
  created_by_email?: string | null;
  created_at?: string;
  old_slugs?: string[];
};

export const SITE_HOST = 'visit.alliancecompanies.in';

// Same rules as server/slug.ts; the server is the one that enforces them.
export function slugify(name: string) {
  return name
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^(adv|dr|ca|cs|mr|mrs|ms|er)\.?\s+/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
