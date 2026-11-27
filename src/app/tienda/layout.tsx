import type { Metadata } from 'next';
import React from 'react';
import WhatsAppFloatingButton from '@/components/WhatsAppFloatingButton';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://tienda.lanahora.com').replace(/\/$/, '');

export const metadata: Metadata = {
  title: 'LanaTienda — Tu tienda en línea a 16 quincenas fijas',
  description:
    'Compra celulares, electrónica, línea blanca y hogar a 16 quincenas fijas sin enganche con tu crédito LanAhora y tu distribuidora autorizada.',
  alternates: {
    canonical: '/tienda',
  },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    url: `${SITE_URL}/tienda`,
    siteName: 'LanaTienda · Financiera LanAhora',
    title: 'LanaTienda — Compra a 16 quincenas fijas sin enganche',
    description:
      'Catálogo oficial de Financiera LanAhora. Solicita tu pedido a 16 quincenas con tu distribuidora autorizada.',
    images: [{ url: '/tienda/banners/banner_1.webp', alt: 'LanaTienda a 16 quincenas fijas' }],
  },
  icons: {
    icon: '/tienda/logo-tienda-blanco.png',
  },
};

const storeJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Store',
  name: 'LanaTienda — Financiera LanAhora',
  url: `${SITE_URL}/tienda`,
  image: `${SITE_URL}/tienda/banners/banner_1.webp`,
  description: 'Tienda en línea a 16 quincenas fijas con crédito por vale digital de Financiera LanAhora.',
  telephone: '+52-844-601-1797',
  priceRange: '$$',
};

export default function TiendaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans selection:bg-amber-400 selection:text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd) }}
      />
      {children}
      <WhatsAppFloatingButton message="¡Hola! Tengo una duda sobre un producto de LanaTienda a 16 quincenas." />
    </div>
  );
}
