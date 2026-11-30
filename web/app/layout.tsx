import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque } from 'next/font/google';
import './globals.css';

const font = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font', display: 'swap' });

export const metadata: Metadata = {
  title: 'Alliance Group of Companies',
  description: 'Member profiles from Alliance Group of Companies.',
  metadataBase: new URL(process.env.SITE_URL || 'https://visit.alliancecompanies.in'),
};
export const viewport: Viewport = { themeColor: '#1b2b4b', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
