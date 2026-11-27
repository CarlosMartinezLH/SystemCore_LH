'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Printer, ShieldCheck } from 'lucide-react';
import { INITIAL_DISTRIBUIDORES } from '@/lib/data/coreData';
import { formatMoney } from '@/lib/utils/formatters';

const VALES_RELACION = [
  { folio: 'V-50480', cliente: 'ESPERANZA BUSTAMANTE FLORES', pago: '6/12', saldo: 6278.4, cuota: 1046.4 },
  { folio: 'V-50481', cliente: 'ERIKA LUNA RODRÍGUEZ', pago: '4/10', saldo: 5820.0, cuota: 970.0 },
  { folio: 'V-50484', cliente: 'ALEJANDRA GUILLÉN MORALES', pago: '5/14', saldo: 11250.0, cuota: 1250.0 },
  { folio: 'V-50487', cliente: 'ANA CECILIA AGUILERA RUIZ', pago: '7/12', saldo: 7120.5, cuota: 1424.1 },
  { folio: 'V-50490', cliente: 'PAOLA MORALES HERNÁNDEZ', pago: '3/12', saldo: 9410.0, cuota: 1045.5 },
  { folio: 'V-50492', cliente: 'LAURA BUSTAMANTE GARCÍA', pago: '2/14', saldo: 12500.0, cuota: 2100.0 },
  { folio: 'V-50495', cliente: 'ANDREA ALARCÓN PÉREZ', pago: '8/10', saldo: 7433.09, cuota: 2138.0 },
];

function RelacionPublicContent() {
  const params = useSearchParams();
  const dvParam = Number(params.get('dv') || '1002');
  const token = params.get('p');
  const dv = INITIAL_DISTRIBUIDORES.find((d) => d.noDist === dvParam) || INITIAL_DISTRIBUIDORES[0];

  const totalVales = VALES_RELACION.reduce((s, v) => s + v.cuota, 0);
  const prestamoPersonal = 1360;
  const seguro = 90;
  const totalBruto = totalVales + prestamoPersonal + seguro;
  const bonificacion18 = 1629.83;
  const netoPuntual = totalBruto - bonificacion18;

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 text-slate-800">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8 space-y-5 print:shadow-none print:border-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-blue-600 pb-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
              LanAhora SOFOM E.N.R. · Descarga Pública de Relación (/rel)
            </p>
            <h1 className="text-xl font-black text-slate-900">Relación Oficial de Cobranza Quincenal</h1>
            {token && <p className="text-[10px] font-mono text-slate-400">Token público: {token}</p>}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 print:hidden cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Imprimir / PDF
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div><span className="text-slate-500">Distribuidora:</span> <p className="font-black text-slate-900">#{dv.noDist} {dv.nombreDistribuidor}</p></div>
          <div><span className="text-slate-500">Sucursal / Nivel:</span> <p className="font-bold">{dv.sucursal} · {dv.nivel}</p></div>
          <div><span className="text-slate-500">Fecha de Corte:</span> <p className="font-mono font-bold text-blue-700">23/11/2026</p></div>
        </div>

        <table className="w-full text-xs">
          <thead className="bg-slate-100 text-[10px] font-extrabold uppercase text-slate-600">
            <tr>
              <th className="px-3 py-2 text-left">Vale</th>
              <th className="px-3 py-2 text-left">Cliente Final</th>
              <th className="px-3 py-2 text-center">Pago</th>
              <th className="px-3 py-2 text-right">Saldo</th>
              <th className="px-3 py-2 text-right">Cuota Corte</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {VALES_RELACION.map((v) => (
              <tr key={v.folio}>
                <td className="px-3 py-2 font-bold">{v.folio}</td>
                <td className="px-3 py-2 font-sans font-semibold text-slate-800">{v.cliente}</td>
                <td className="px-3 py-2 text-center">{v.pago}</td>
                <td className="px-3 py-2 text-right text-slate-600">{formatMoney(v.saldo)}</td>
                <td className="px-3 py-2 text-right font-bold text-slate-900">{formatMoney(v.cuota)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1">
            <p className="font-extrabold text-blue-900 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Referencias de Pago</p>
            <p><strong>STP SPEI CLABE:</strong> <span className="font-mono">6461801570000{dv.noDist}8</span></p>
            <p><strong>Banorte Convenio:</strong> <span className="font-mono">045891 · Ref DV{dv.noDist}</span></p>
            <p><strong>PayNet (+ $11 comisión):</strong> <span className="font-mono">9900{dv.noDist}20261123</span></p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 text-white text-xs space-y-1.5 font-mono">
            <div className="flex justify-between"><span>Vales ({VALES_RELACION.length}):</span><span>{formatMoney(totalVales)}</span></div>
            <div className="flex justify-between"><span>Préstamo Personal DV (6/10):</span><span>{formatMoney(prestamoPersonal)}</span></div>
            <div className="flex justify-between"><span>Seguro Protección:</span><span>{formatMoney(seguro)}</span></div>
            <div className="flex justify-between border-t border-slate-700 pt-1"><span>Total Bruto Quincenal:</span><strong>{formatMoney(totalBruto)}</strong></div>
            <div className="flex justify-between text-emerald-400"><span>Bonificación Pronto Pago (18%):</span><strong>-{formatMoney(bonificacion18)}</strong></div>
            <div className="flex justify-between text-sm font-black border-t border-slate-700 pt-1.5 text-white"><span>NETO A PAGAR HOY:</span><span>{formatMoney(netoPuntual)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RelacionPublicPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Cargando relación oficial...</div>}>
      <RelacionPublicContent />
    </Suspense>
  );
}
