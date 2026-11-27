'use client';

import React from 'react';
import { MessageCircle } from 'lucide-react';

interface WhatsAppFloatingButtonProps {
  message?: string;
}

const DEFAULT_WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '528446011797').replace(/\D/g, '');

export default function WhatsAppFloatingButton({
  message = '¡Hola! Necesito atención sobre Financiera LanAhora / LanaTienda.',
}: WhatsAppFloatingButtonProps) {
  const href = `https://wa.me/${DEFAULT_WHATSAPP}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contactar a Financiera LanAhora por WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-3 shadow-xl border border-emerald-500/40 font-bold text-xs sm:text-sm transition focus:outline-none focus:ring-4 focus:ring-emerald-500/40"
    >
      <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp LanAhora</span>
    </a>
  );
}
