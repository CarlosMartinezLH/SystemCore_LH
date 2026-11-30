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

const RESUMEN_CONTABLE_OLA1 = [
  { sucursal: 'SALTILLO', colocacionMes: 2840000, cobranzaAplicada: 2415000, bonificaciones: 342100, interesesCobrados: 412850, ivaTrasladado: 66056, seguroCobrado: 28400 },
  { sucursal: 'TORREÓN', colocacionMes: 2190000, cobranzaAplicada: 1894000, bonificaciones: 268400, interesesCobrados: 318400, ivaTrasladado: 50944, seguroCobrado: 21900 },
  { sucursal: 'GÓMEZ PALACIO', colocacionMes: 1865000, cobranzaAplicada: 1610000, bonificaciones: 224800, interesesCobrados: 274900, ivaTrasladado: 43984, seguroCobrado: 19200 },
  { sucursal: 'MONCLOVA', colocacionMes: 1320000, cobranzaAplicada: 1148000, bonificaciones: 158200, interesesCobrados: 192100, ivaTrasladado: 30736, seguroCobrado: 13400 },
];

export function ContabilidadAvanzadaView() {
  const [subTab, setSubTab] = useState<'devengamientos' | 'resumen'>('devengamientos');
  const [fechaCorte, setFechaCorte] = useState('2026-11-30');
  const [toast, setToast] = useState<string | null>(null);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  const handleExportDevengamientos = () => {
    const ws = XLSX.utils.json_to_sheet(DEVENGAMIENTOS_SUCURSAL);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Devengamientos');
    XLSX.writeFile(wb, `Reportes_Contables_Devengamientos_${fechaCorte}.xlsx`);
    notify(`Reporte de devengamientos exportado (${fechaCorte}).`);
  };

  const handleExportResumenContable = () => {
    const ws = XLSX.utils.json_to_sheet(RESUMEN_CONTABLE_OLA1);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ResumenContable');
    XLSX.writeFile(wb, `Reporte_Contable_Ingresos_Bonificaciones_${fechaCorte}.xlsx`);
    notify(`Resumen contable exportado a Excel (${fechaCorte}).`);
  };

  const totalDev = DEVENGAMIENTOS_SUCURSAL.reduce((s, r) => s + r.totalDevengado, 0);
  const totalInt = DEVENGAMIENTOS_SUCURSAL.reduce((s, r) => s + r.interesDevengado, 0);
  const totalIva = DEVENGAMIENTOS_SUCURSAL.reduce((s, r) => s + r.ivaDevengado, 0);
  const totalSeg = DEVENGAMIENTOS_SUCURSAL.reduce((s, r) => s + r.seguroDevengado, 0);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          {[
            { id: 'devengamientos', label: 'Devengamientos por Sucursal' },
            { id: 'resumen', label: 'Resumen Ingresos, IVA y Bonificaciones' },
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

        <div className="flex items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300/60 text-[#7a4602] font-bold">
            Ola 1 (A5): Solo Reportes Contables · Sin generación de pólizas
          </span>
          <input
            type="date"
            value={fechaCorte}
            onChange={(e) => setFechaCorte(e.target.value)}
            className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-700"
          />
        </div>
      </div>

      {toast && (
        <div className="mx-5 mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {subTab === 'devengamientos' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase text-slate-400">Reportes Contables · Corte {fechaCorte}</p>
                <h2 className="text-base font-black text-slate-900">Devengamiento de Intereses, IVA y Seguros por Sucursal</h2>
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

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Interés Devengado', value: formatMoney(totalInt), color: 'text-blue-700' },
              { label: 'IVA Trasladado (16%)', value: formatMoney(totalIva), color: 'text-slate-900' },
              { label: 'Seguros Devengados', value: formatMoney(totalSeg), color: 'text-emerald-700' },
              { label: 'Total Devengado', value: formatMoney(totalDev), color: 'text-blue-700' },
            ].map((k) => (
              <div key={k.label} className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-400">{k.label}</p>
                <p className={`text-lg font-black font-mono mt-1 ${k.color}`}>{k.value}</p>
              </div>
            ))}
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

      {subTab === 'resumen' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Consolidado Contable Mensual · {fechaCorte}</p>
              <h2 className="text-base font-black text-slate-900">Ingresos, Colocación, Cobranza y Bonificaciones por Sucursal</h2>
            </div>
            <button
              type="button"
              onClick={handleExportResumenContable}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Exportar Excel Contabilidad
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 text-left">Sucursal</th>
                  <th className="px-4 py-2.5 text-right">Colocación Mes</th>
                  <th className="px-4 py-2.5 text-right">Cobranza Aplicada</th>
                  <th className="px-4 py-2.5 text-right">Bonificaciones</th>
                  <th className="px-4 py-2.5 text-right">Interés Cobrado</th>
                  <th className="px-4 py-2.5 text-right">IVA 16%</th>
                  <th className="px-4 py-2.5 text-right">Seguro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RESUMEN_CONTABLE_OLA1.map((r) => (
                  <tr key={r.sucursal} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold text-slate-900">{r.sucursal}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatMoney(r.colocacionMes)}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">{formatMoney(r.cobranzaAplicada)}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-amber-700">{formatMoney(r.bonificaciones)}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatMoney(r.interesesCobrados)}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatMoney(r.ivaTrasladado)}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatMoney(r.seguroCobrado)}</td>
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
