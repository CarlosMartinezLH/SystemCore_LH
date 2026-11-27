import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield, ArrowLeft, Lock, Cookie, Mail } from 'lucide-react';
import WhatsAppFloatingButton from '@/components/WhatsAppFloatingButton';

export const metadata: Metadata = {
  title: 'Política de Privacidad',
  description:
    'Aviso de Privacidad Integral (LFPDPPP) y política de cookies de Financiera LanAhora (SOFOM E.N.R.), SystemCore y LanaTienda.',
  alternates: { canonical: '/privacidad' },
};

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-[#132A60] text-white border-b border-blue-900/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/lanahora-logo.png" alt="Financiera LanAhora" className="h-8 w-auto object-contain bg-white rounded-lg px-2 py-1" />
            <div>
              <p className="text-xs font-semibold text-blue-200 uppercase tracking-wider">Protección de Datos (LFPDPPP)</p>
              <h1 className="text-lg sm:text-xl font-bold leading-tight">Política de Privacidad y Cookies</h1>
            </div>
          </div>
          <Link
            href="/tienda"
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 hover:bg-white/25 text-white px-3 py-2 rounded-lg transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a LanaTienda</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#132A60]">
            <Shield className="w-5 h-5" />
            <h2 className="text-base sm:text-lg font-bold">1. Responsable y Finalidades del Tratamiento</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            <strong>Financiera LanAhora / Solu Regio S.A. de C.V., SOFOM, E.N.R.</strong>, con domicilio en C. Hidalgo #382 Nte., Col.
            Centro, C.P. 25000, Saltillo, Coahuila, es responsable del tratamiento y protección de tus datos personales conforme a la Ley
            Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP).
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            Los datos recabados (identificación, CURP, contacto, domicilio, datos bancarios CLABE y validación biométrica) se utilizan
            exclusivamente para: (i) evaluación, originación, dispersión y cobranza de créditos y pedidos en LanaTienda; (ii) prevención
            de fraude, verificación de identidad (RENAPO/INE) y cumplimiento PLD/FT; y (iii) atención a clientes y distribuidoras.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#132A60]">
            <Lock className="w-5 h-5" />
            <h2 className="text-base sm:text-lg font-bold">2. Transferencias y Derechos ARCO</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            Tus datos podrán ser transferidos únicamente cuando sea necesario para cumplir obligaciones legales o contractuales con
            Sociedades de Información Crediticia (Buró de Crédito / Círculo de Crédito), proveedores de dispersión bancaria (STP /
            Banorte), validación de identidad (Nubarium) y autoridades competentes (CNBV, CONDUSEF, UIF).
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            Puedes ejercer en cualquier momento tus derechos de <strong>Acceso, Rectificación, Cancelación u Oposición (ARCO)</strong>{' '}
            enviando tu solicitud al correo{' '}
            <a href="mailto:privacidad@lanahora.com.mx" className="text-blue-700 font-semibold underline">
              privacidad@lanahora.com.mx
            </a>
            .
          </p>
        </section>

        <section id="cookies" className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#132A60]">
            <Cookie className="w-5 h-5" />
            <h2 className="text-base sm:text-lg font-bold">3. Política de Cookies y Analítica</h2>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 leading-relaxed">
            <li>
              <strong>Cookies técnicas y de sesión (esenciales):</strong> Necesarias para mantener sesiones autenticadas seguras,
              preferencias del carrito en LanaTienda y protección contra fraude/CSRF.
            </li>
            <li>
              <strong>Cookies de analítica (opcionales):</strong> Solo se activan si otorgas tu consentimiento expreso en el aviso de
              cookies para medir desempeño de carga y mejorar la experiencia de uso.
            </li>
          </ul>
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 border-t border-slate-100">
            <Link href="/aviso-legal" className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline">
              <Mail className="w-3.5 h-3.5" />
              Ver Aviso Legal y Términos de Uso
            </Link>
            <span>Última actualización: Noviembre 2026</span>
          </div>
        </section>
      </main>

      <WhatsAppFloatingButton />
    </div>
  );
}
