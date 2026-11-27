'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { COOKIE_CONSENT_KEY } from './CookieConsentBanner';

const GA_ID = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '').trim();

export default function AnalyticsLoader() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!GA_ID) return;
    const syncConsent = () => {
      try {
        setAllowed(window.localStorage.getItem(COOKIE_CONSENT_KEY) === 'all');
      } catch {
        setAllowed(false);
      }
    };
    syncConsent();
    window.addEventListener('lanahora:cookies-updated', syncConsent);
    return () => window.removeEventListener('lanahora:cookies-updated', syncConsent);
  }, []);

  if (!GA_ID || !allowed) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
        strategy="afterInteractive"
      />
      <Script id="lanahora-ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID.replace(/[^A-Za-z0-9_-]/g, '')}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
