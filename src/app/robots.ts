import type { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://tienda.lanahora.com').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/tienda', '/aviso-legal', '/privacidad'],
        disallow: ['/api/', '/rec', '/rel', '/lanapp', '/asesores', '/tienda/ref', '/tienda/refPromologistic'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
