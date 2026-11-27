'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import { INITIAL_DISTRIBUIDORES } from '@/lib/data/coreData';
import { formatMoney } from '@/lib/utils/formatters';

const RECIBOS_DEMO = [
  { folio: 'V-50480', cliente: 'ESPERANZA BUSTAMANTE FLORES', pago: '6 de 12', cuota: 1046.4, saldo: 6278.4 },
  { folio: 'V-50481', cliente: 'ERIKA LUNA RODRÍGUEZ', pago: '4 de 10', cuota: 970.0, saldo: 5820.0 },
  { folio: 'V-50484', cliente: 'ALEJANDRA GUILLÉN MORALES', pago: '5 de 14', cuota: 1250.0, saldo: 11250.0 },
  { folio: 'V-50487', cliente: 'ANA CECILIA AGUILERA RUIZ', pago: '7 de 12', cuota: 1424.1, saldo: 7120.5 },
];

function RecibosPublicContent() {
  const params = useSearchParams();
  const dvParam = Number(params.get('dv') || '1002');
  const dv = INITIAL_DISTRIBUIDORES.find((d) => d.noDist === dvParam) || INITIAL_DISTRIBUIDORES[0];

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 text-slate-800">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between print:hidden">
          <div>
            <p className="text-[10px] font-extrabold uppercase text-blue-600">LanAhora · Talonario Público (/rec)</p>
            <h1 className="text-base font-black text-slate-900">
              Recibos de Cliente Final — DV #{dv.noDist} {dv.nombreDistribuidor}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Imprimir Talonario
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {RECIBOS_DEMO.map((r) => (
            <div key={r.folio} className="bg-white rounded-xl border-2 border-dashed border-slate-300 p-5 text-xs space-y-2.5 break-inside-avoid">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <p className="font-black text-slate-900">LANAHORA SOFOM E.N.R.</p>
                  <p className="text-[10px] text-slate-500">RECIBO DE PAGO CLIENTE FINAL (CORTE 23/11/2026)</p>
                </div>
                <span className="font-mono font-black text-blue-700">{r.folio}</span>
              </div>
              <div className="space-y-1">
                <p><span className="text-slate-500">Cliente:</span> <strong>{r.cliente}</strong></p>
                <p><span className="text-slate-500">Distribuidora:</span> <strong>#{dv.noDist} {dv.nombreDistribuidor}</strong></p>
                <p><span className="text-slate-500">Número de Pago:</span> <strong className="font-mono">{r.pago}</strong></p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between font-mono">
                <div>
                  <p className="text-[10px] text-slate-500 font-sans">Importe Quincenal</p>
                  <p className="text-base font-black text-slate-900">{formatMoney(r.cuota)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-500 font-sans">Saldo Restante</p>
                  <p className="text-xs font-bold text-slate-700">{formatMoney(r.saldo)}</p>
                </div>
              </div>
              <div className="pt-6 flex justify-between text-[10px] text-slate-500">
                <span className="border-t border-slate-400 pt-1 w-28 text-center">Firma Distribuidora</span>
                <span className="border-t border-slate-400 pt-1 w-28 text-center">Firma Cliente</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function RecibosPublicPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Cargando recibos...</div>}>
      <RecibosPublicContent />
    </Suspense>
  );
}
