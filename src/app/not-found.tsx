import Link from 'next/link';
import { Home, ShoppingBag, ShieldAlert } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f0f4fa] px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-lg p-8 text-center space-y-6">
        <div className="flex justify-center">
          <img src="/lanahora-logo.png" alt="Financiera LanAhora" className="h-10 w-auto object-contain" />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#132A60] text-xs font-bold border border-blue-200">
          <ShieldAlert className="w-4 h-4" />
          <span>Error 404 · Página no encontrada</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-slate-900">No encontramos esta ruta</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Es posible que el enlace haya cambiado o que la dirección esté incompleta. Elige a dónde deseas continuar:
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#132A60] hover:bg-blue-900 text-white text-sm font-bold transition shadow-xs"
          >
            <Home className="w-4 h-4" />
            <span>Ir a SystemCore</span>
          </Link>
          <Link
            href="/tienda"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold transition border border-slate-300"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Ir a LanaTienda</span>
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-4 text-xs text-slate-600">
          <Link href="/aviso-legal" className="hover:text-[#132A60] underline">
            Aviso Legal
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/privacidad" className="hover:text-[#132A60] underline">
            Política de Privacidad
          </Link>
        </div>
      </div>
    </main>
  );
}
