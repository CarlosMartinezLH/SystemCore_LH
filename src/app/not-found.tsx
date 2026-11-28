import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f4f8fc] px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#7a4602]/15 shadow-lg overflow-hidden">
        <div className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#0065b0]" />
          <div className="w-20 bg-[#fec62c]" />
          <div className="w-10 bg-[#43af37]" />
        </div>
        <div className="p-8 text-center space-y-6">
          <div className="flex justify-center py-1">
            <img src="/lanahora-logo.png" alt="Financiera LanAhora" className="h-12 w-auto object-contain" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#edf6fc] text-[#0065b0] text-xs font-bold border border-[#0065b0]/20">
            <ShieldAlert className="w-4 h-4" />
            <span>Error 404 · Página no encontrada</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-[#0065b0]">No encontramos esta ruta</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Es posible que el enlace haya cambiado o que la dirección esté incompleta.
            </p>
          </div>

          <div className="pt-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0065b0] hover:text-[#004e8a] underline underline-offset-4 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al inicio</span>
            </Link>
          </div>

          <div className="pt-4 border-t border-[#7a4602]/15 flex items-center justify-center gap-4 text-xs text-slate-600">
            <Link href="/aviso-legal" className="hover:text-[#0065b0] underline">
              Aviso Legal
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/privacidad" className="hover:text-[#0065b0] underline">
              Política de Privacidad
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
