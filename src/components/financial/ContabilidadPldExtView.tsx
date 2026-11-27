'use client';

import React, { useState } from 'react';
import { Receipt, Download, FileSpreadsheet, Scale, CheckCircle2, ShieldAlert } from 'lucide-react';
import * as XLSX from 'xlsx';
import ContabilidadView from '@/components/ContabilidadView';
import BuzonPLDView from '@/components/BuzonPLDView';
import { formatMoney } from '@/lib/utils/formatters';

const DEVENGAMIENTOS_SUCURSAL = [
  { sucursal: 'SALTILLO', creditosActivos: 682, interesDevengado: 412850, ivaDevengado: 66056, seguroDevengado: 28400, totalDevengado: 507306 },
  { sucursal: 'TORREÓN', creditosActivos: 514, interesDevengado: 318400, ivaDevengado: 50944, seguroDevengado: 21900, totalDevengado: 391244 },
  { sucursal: 'GÓMEZ PALACIO', creditosActivos: 448, interesDevengado: 274900, ivaDevengado: 43984, seguroDevengado: 19200, totalDevengado: 338084 },
  { sucursal: 'MONCLOVA', creditosActivos: 312, interesDevengado: 192100, ivaDevengado: 30736, seguroDevengado: 13400, totalDevengado: 236236 },
];

const OPERACIONES_PLD_CNBV = [
  { folio: 'PLD-CNBV-2026-014', tipo: 'INUSUAL', fecha: '22/11/2026', persona: 'JORGE LUIS CONTRERAS DÍAZ', curp: 'CODJ770403HCLRR01', sucursal: 'MONCLOVA', monto: 89400, motivo: 'Liquidación anticipada en efectivo superior al umbral habitual de la plaza', dictamen: 'EN_ANALISIS_OC' },
  { folio: 'PLD-CNBV-2026-011', tipo: 'PREOCUPANTE', fecha: '18/11/2026', persona: 'OPERADOR INTERNO #19', curp: 'N/A', sucursal: 'TORREÓN', monto: 24000, motivo: 'Intento de modificación de CLABE destino sin validación documental previa', dictamen: 'REPORTADO_UIF' },
  { folio: 'PLD-CNBV-2026-009', tipo: 'INUSUAL', fecha: '12/11/2026', persona: 'MARCELA VÁZQUEZ MEDINA', curp: 'VAMM790115MCLRR08', sucursal: 'MONCLOVA', monto: 65000, motivo: 'Múltiples depósitos fraccionados en corresponsal OXXO/PayNet en 48 horas', dictamen: 'DESCARTADO' },
];

function downloadTxt(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ContabilidadAvanzadaView() {
  const [subTab, setSubTab] = useState<'polizas' | 'devengamientos' | 'contpaq'>('polizas');
  const [fechaContpaq, setFechaContpaq] = useState('2026-11-23');
  const [toast, setToast] = useState<string | null>(null);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  const handleExportDevengamientos = () => {
    const ws = XLSX.utils.json_to_sheet(DEVENGAMIENTOS_SUCURSAL);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Devengamientos');
    XLSX.writeFile(wb, `Devengamientos_Sucursal_${fechaContpaq}.xlsx`);
  };

  const handleExportContpaq = (tipo: 'COBRANZA' | 'CANJES') => {
    const content = [
      `P  ${fechaContpaq.replace(/-/g, '')}  ${tipo === 'COBRANZA' ? '1' : '2'}  101  INTEGRACION CONTPAQ ${tipo} DIARIA LANAHORA`,
      `M  102-01-001  ${tipo === 'COBRANZA' ? '248500.00  0.00' : '0.00  164000.00'}  REF-${fechaContpaq}`,
      `M  105-01-001  ${tipo === 'COBRANZA' ? '0.00  248500.00' : '164000.00  0.00'}  CARTERA-${tipo}`,
    ].join('\r\n');
    downloadTxt(`CONTPAQ_${tipo}_${fechaContpaq}.txt`, content);
    notify(`Archivo de Integración Contpaq (${tipo}) generado para ${fechaContpaq}.`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          {[
            { id: 'polizas', label: 'Pólizas, Balanza y Conciliación' },
            { id: 'devengamientos', label: 'Devengamientos por Sucursal y Desembolso' },
            { id: 'contpaq', label: 'Integración Contpaq Diaria' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                subTab === t.id ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="mx-5 mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {subTab === 'polizas' && <ContabilidadView />}

      {subTab === 'devengamientos' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase text-slate-400">repDevengamientosXSucursal & PorDesembolsos</p>
                <h2 className="text-base font-black text-slate-900">Devengamiento de Intereses, IVA y Seguros</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportDevengamientos}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Exportar Excel
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 text-left">Sucursal</th>
                  <th className="px-4 py-2.5 text-center">Créditos Activos</th>
                  <th className="px-4 py-2.5 text-right">Interés Devengado</th>
                  <th className="px-4 py-2.5 text-right">IVA Devengado</th>
                  <th className="px-4 py-2.5 text-right">Seguro Devengado</th>
                  <th className="px-4 py-2.5 text-right">Total Devengado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DEVENGAMIENTOS_SUCURSAL.map((r) => (
                  <tr key={r.sucursal} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold text-slate-900">{r.sucursal}</td>
                    <td className="px-4 py-2.5 text-center font-mono">{r.creditosActivos}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatMoney(r.interesDevengado)}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatMoney(r.ivaDevengado)}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatMoney(r.seguroDevengado)}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-black text-blue-700">{formatMoney(r.totalDevengado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'contpaq' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="max-w-2xl bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4 text-xs">
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">IntegracionContable.aspx</p>
              <h2 className="text-base font-black text-slate-900">Exportación Diaria de Pólizas para Contpaq i</h2>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Fecha de Operación Contable</label>
              <input
                type="date"
                value={fechaContpaq}
                onChange={(e) => setFechaContpaq(e.target.value)}
                className="block mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleExportContpaq('COBRANZA')}
                className="p-4 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between font-black text-blue-800">
                  <span>Póliza Cobranza Diaria</span>
                  <Download className="w-4 h-4" />
                </div>
                <p className="text-[11px] text-slate-600">Genera archivo delimitado para importación directa en Contpaq (Ingresos y Bonificaciones).</p>
              </button>
              <button
                type="button"
                onClick={() => handleExportContpaq('CANJES')}
                className="p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left space-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between font-black text-emerald-800">
                  <span>Póliza Canjes y Desembolsos</span>
                  <Download className="w-4 h-4" />
                </div>
                <p className="text-[11px] text-slate-600">Genera póliza diaria de colocación de vales, intereses por devengar y egresos STP.</p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PldCumplimientoExtView() {
  const [subTab, setSubTab] = useState<'buzon' | 'cnbv'>('buzon');
  const [tipoFilter, setTipoFilter] = useState<'TODOS' | 'INUSUAL' | 'PREOCUPANTE'>('TODOS');

  const filtered = OPERACIONES_PLD_CNBV.filter((o) => tipoFilter === 'TODOS' || o.tipo === tipoFilter);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-2.5 flex items-center justify-between shrink-0">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          <button
            type="button"
            onClick={() => setSubTab('buzon')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${subTab === 'buzon' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600'}`}
          >
            Buzón Confidencial PLD/FT
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cnbv')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${subTab === 'cnbv' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600'}`}
          >
            Reporte Operaciones CNBV / UIF (reporteOperaciones)
          </button>
        </div>
      </div>

      {subTab === 'buzon' ? (
        <BuzonPLDView />
      ) : (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase text-slate-400">Cumplimiento Normativo SOFOM E.N.R. · CASFIM</p>
                <h2 className="text-base font-black text-slate-900">Reporte de Operaciones Inusuales y Preocupantes</h2>
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={tipoFilter}
                onChange={(e) => setTipoFilter(e.target.value as typeof tipoFilter)}
                className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="TODOS">Todas (Inusuales y Preocupantes)</option>
                <option value="INUSUAL">Operaciones Inusuales</option>
                <option value="PREOCUPANTE">Operaciones Internas Preocupantes</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const ws = XLSX.utils.json_to_sheet(filtered);
                  const wb = XLSX.utils.book_new();
                  XLSX.utils.book_append_sheet(wb, ws, 'PLD_CNBV');
                  XLSX.writeFile(wb, 'Reporte_Operaciones_PLD_CNBV.xlsx');
                }}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Exportar Layout CNBV
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left">Folio / Tipo</th>
                  <th className="px-3 py-2.5 text-left">Sujeto / CURP</th>
                  <th className="px-3 py-2.5 text-left">Motivo de Alerta</th>
                  <th className="px-3 py-2.5 text-right">Monto</th>
                  <th className="px-3 py-2.5 text-center">Dictamen Oficial Cumplimiento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((o) => (
                  <tr key={o.folio} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono">
                      <div className="font-bold text-slate-900">{o.folio}</div>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[9px] font-extrabold ${o.tipo === 'PREOCUPANTE' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                        {o.tipo}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-800">{o.persona}</div>
                      <div className="text-[10px] font-mono text-slate-500">{o.curp} · {o.sucursal}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 max-w-md">{o.motivo}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold">{formatMoney(o.monto)}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200 text-[10px] font-bold inline-flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3 text-rose-600" /> {o.dictamen}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
