import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import { PwaProvider } from '@/components/pwa-provider';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'DIU Connect', template: '%s | DIU Connect' },
  description:
    'The professional networking and collaboration platform for Daffodil International University.',
  applicationName: 'DIU Connect',
  appleWebApp: { capable: true, title: 'DIU Connect', statusBarStyle: 'default' },
  icons: { apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#086862',
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <PwaProvider>
          <Providers>{children}</Providers>
        </PwaProvider>
      </body>
    </html>
  );
}
