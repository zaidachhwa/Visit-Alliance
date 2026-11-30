// Paths the site itself uses. A person's slug can never be one of these.
export const RESERVED = new Set([
  'admin', 'login', 'logout', 'set-password', 'api', 'uploads', 'assets', 'static', 'public',
  '_next', 'auth', 'qr', 'vcard', 'print', 'not-found', '404', '500', 'www', 'help', 'about',
  'privacy', 'terms', 'contact', 'favicon', 'robots', 'sitemap', 'index', 'new',
]);

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugify(name: string): string {
  return name
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^(adv|dr|ca|cs|mr|mrs|ms|er)\.?\s+/, '') // titles stay in display name
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Returns an error message, or null if the slug's shape is allowed. Uniqueness is checked against the DB. */
export function slugShapeError(slug: string): string | null {
  if (!slug) return 'Slug is required.';
  if (!SLUG_RE.test(slug)) return 'Use lowercase letters, numbers and single hyphens only.';
  if (slug.length > 60) return 'Keep the slug under 60 characters.';
  if (RESERVED.has(slug)) return `"${slug}" is used by the site itself. Pick another slug.`;
  return null;
}
