import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'DIU Connect',
    short_name: 'DIU Connect',
    description: 'Professional networking and collaboration for Daffodil International University.',
    lang: 'en',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#f6f7f9',
    theme_color: '#086862',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      { name: 'Your feed', short_name: 'Home', url: '/dashboard' },
      { name: 'Find people', short_name: 'People', url: '/members' },
      { name: 'Opportunities', url: '/opportunities' },
    ],
  };
}
