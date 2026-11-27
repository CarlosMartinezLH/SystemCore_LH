'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';

export const COOKIE_CONSENT_KEY = 'lanahora_cookie_consent_v1';
export type CookieConsentValue = 'all' | 'essential';

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Ignore storage access errors in restricted webviews
    }
  }, []);

  const savePreference = (value: CookieConsentValue) => {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, value);
      window.dispatchEvent(new CustomEvent('lanahora:cookies-updated', { detail: value }));
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 bg-slate-900 text-white border border-slate-700 rounded-2xl shadow-2xl p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-400/40 flex items-center justify-center shrink-0 mt-0.5">
          <Cookie className="w-4 h-4 text-blue-300" />
        </div>
        <div className="space-y-3 text-xs leading-relaxed">
          <p className="text-slate-100">
            Usamos cookies esenciales de sesión y, con tu permiso, cookies de analítica para mejorar la experiencia en{' '}
            <strong>LanAhora</strong>. Consulta nuestra{' '}
            <Link href="/privacidad#cookies" className="text-blue-300 hover:text-blue-200 underline font-semibold">
              Política de Privacidad
            </Link>
            .
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => savePreference('all')}
              className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold transition cursor-pointer"
            >
              Aceptar todas
            </button>
            <button
              type="button"
              onClick={() => savePreference('essential')}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-semibold transition cursor-pointer"
            >
              Solo esenciales
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
