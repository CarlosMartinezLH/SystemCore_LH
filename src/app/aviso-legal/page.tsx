import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft, Building2, Scale, FileText } from 'lucide-react';
import WhatsAppFloatingButton from '@/components/WhatsAppFloatingButton';

export const metadata: Metadata = {
  title: 'Aviso Legal',
  description:
    'Aviso legal, datos societarios y condiciones de uso de las plataformas digitales de Financiera LanAhora (SOFOM E.N.R.).',
  alternates: { canonical: '/aviso-legal' },
};

export default function AvisoLegalPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-[#132A60] text-white border-b border-blue-900/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/lanahora-logo.png" alt="Financiera LanAhora" className="h-8 w-auto object-contain bg-white rounded-lg px-2 py-1" />
            <div>
              <p className="text-xs font-semibold text-blue-200 uppercase tracking-wider">Marco Legal</p>
              <h1 className="text-lg sm:text-xl font-bold leading-tight">Aviso Legal y Términos de Uso</h1>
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
            <Building2 className="w-5 h-5" />
            <h2 className="text-base sm:text-lg font-bold">1. Identidad del Titular</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            Las plataformas digitales <strong>LanAhora SystemCore</strong> y <strong>LanaTienda</strong> son operadas por{' '}
            <strong>Financiera LanAhora / Solu Regio S.A. de C.V., SOFOM, E.N.R.</strong>, con domicilio matriz en{' '}
            <strong>C. Hidalgo #382 Nte., Col. Centro, C.P. 25000, Saltillo, Coahuila, México</strong>.
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            En cumplimiento del artículo 87-J de la Ley General de Organizaciones y Actividades Auxiliares del Crédito, para su
            constitución y operación como Sociedad Financiera de Objeto Múltiple, Entidad No Regulada (SOFOM, E.N.R.), no requiere
            autorización de la Secretaría de Hacienda y Crédito Público, y únicamente está sujeta a la supervisión de la Comisión
            Nacional Bancaria y de Valores (CNBV) para efectos del artículo 56 de la citada Ley, así como al registro ante CONDUSEF.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#132A60]">
            <Scale className="w-5 h-5" />
            <h2 className="text-base sm:text-lg font-bold">2. Condiciones de Uso y Seguridad Anti-Fraude</h2>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 leading-relaxed">
            <li>
              El acceso a <strong>SystemCore</strong> está restringido a personal autorizado y distribuidoras acreditadas de LanAhora.
              Todo intento de acceso no autorizado es registrado y auditado.
            </li>
            <li>
              Las operaciones en <strong>LanaTienda</strong> se canalizan exclusivamente mediante vales digitales y líneas autorizadas a
              través de distribuidoras oficiales. <strong>LanAhora nunca solicita anticipos en efectivo ni depósitos a cuentas personales.</strong>
            </li>
            <li>
              El uso indebido de marcas, logotipos, código fuente, catálogos, diseños o bases de datos está prohibido y protegido por la
              legislación de propiedad industrial y derechos de autor vigente en México.
            </li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#132A60]">
            <FileText className="w-5 h-5" />
            <h2 className="text-base sm:text-lg font-bold">3. Unidad Especializada de Atención a Usuarios (UNE) y Contacto</h2>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            Para aclaraciones, dudas legales o reportes de seguridad, contáctanos a través de{' '}
            <a href="mailto:soporte@lanahora.com.mx" className="text-blue-700 font-semibold underline">
              soporte@lanahora.com.mx
            </a>{' '}
            o en nuestras oficinas de matriz. Consulta también nuestra{' '}
            <Link href="/privacidad" className="text-blue-700 font-semibold underline">
              Política de Privacidad y Uso de Cookies
            </Link>
            .
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Conexión cifrada HTTPS / HSTS
            </span>
            <span>Última actualización: Noviembre 2026</span>
          </div>
        </section>
      </main>

      <WhatsAppFloatingButton />
    </div>
  );
}
