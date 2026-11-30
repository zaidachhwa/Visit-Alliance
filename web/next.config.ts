import type { NextConfig } from 'next';

// Settings come from web/.env (next dev) and web/.env.production (next build / next start), loaded by Next.js itself.

const API = process.env.API_URL || 'http://127.0.0.1:4000';

const config: NextConfig = {
  // The Express API sits behind the same domain, so cookies stay first-party.
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/api/:path*', destination: `${API}/api/:path*` },
        { source: '/uploads/:path*', destination: `${API}/uploads/:path*` },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default config;
