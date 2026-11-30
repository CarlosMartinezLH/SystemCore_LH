'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  RefreshCw,
  CheckCircle2,
  Building2,
  Save,
  Users,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { formatMoney } from '@/lib/utils/formatters';

interface PrevenResumen {
  periodoActual: string;
  aseguradosDvs: number;
  aseguradosCreditos: number;
  totalAseguradosCore: number;
  primaUnitaria: number;
  montoCoreCalculado: number;
  sinCoberturaCount: number;
  saldoExpuestoTotal: number;
}

interface PrevenSucursalRow {
  sucursal: string;
  dvs: number;
  creditos: number;
  totalAsegurados: number;
  primaEstimada: number;
}

interface RiesgoRow {
  tipo: string;
  referencia: string;
  nombre: string;
  sucursal: string;
  saldoExpuesto: number;
  motivo: string;
}

interface ConciliacionRow {
  id: string;
  periodo: string;
  aseguradosCore: number;
  aseguradosFactura: number;
  primaUnitaria: number;
  montoCore: number;
  montoFactura: number;
  diferencia: number;
  sinCoberturaCount: number;
  estatus: string;
  notas: string;
}

export default function AseguradoraPrevenView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resumen, setResumen] = useState<PrevenResumen | null>(null);
  const [porSucursal, setPorSucursal] = useState<PrevenSucursalRow[]>([]);
  const [riesgos, setRiesgos] = useState<RiesgoRow[]>([]);
  const [historial, setHistorial] = useState<ConciliacionRow[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Form de conciliación contra factura mensual Prevén
  const [periodo, setPeriodo] = useState(new Date().toISOString().slice(0, 7));
  const [aseguradosFactura, setAseguradosFactura] = useState('');
  const [montoFactura, setMontoFactura] = useState('');
  const [notas, setNotas] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/preven', { cache: 'no-store' });
      const data = await res.json();
      if (data.ok) {
        setResumen(data.resumen);
        setPorSucursal(data.porSucursal || []);
        setRiesgos(data.sinCoberturaRiesgo || []);
        setHistorial(data.historial || []);
        if (!aseguradosFactura && data.resumen) {
          setAseguradosFactura(String(data.resumen.totalAseguradosCore));
          setMontoFactura(String(data.resumen.montoCoreCalculado));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGuardarConciliacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumen) return;
    setSaving(true);
    try {
      const res = await fetch('/api/preven', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          periodo,
          aseguradosCore: resumen.totalAseguradosCore,
          aseguradosFactura: Number(aseguradosFactura) || resumen.totalAseguradosCore,
          primaUnitaria: resumen.primaUnitaria,
          montoFactura: Number(montoFactura) || resumen.montoCoreCalculado,
          sinCoberturaCount: resumen.sinCoberturaCount,
          notas,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setToast(`Conciliación Prevén del periodo ${periodo} guardada en PostgreSQL.`);
        setTimeout(() => setToast(null), 5000);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExportBasePreven = () => {
    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(
      porSucursal.map((r) => ({
        Sucursal: r.sucursal,
        'DVs Activas': r.dvs,
        'Créditos Vigentes': r.creditos,
        'Total Asegurados Core': r.totalAsegurados,
        'Prima Mensual Estimada (MXN)': r.primaEstimada,
      }))
    );
    XLSX.utils.book_append_sheet(wb, ws1, 'Base_Preven_Sucursal');

    if (riesgos.length > 0) {
      const ws2 = XLSX.utils.json_to_sheet(
        riesgos.map((r) => ({
          Tipo: r.tipo,
          Referencia: r.referencia,
          Nombre: r.nombre,
          Sucursal: r.sucursal,
          'Saldo Expuesto': r.saldoExpuesto,
          'Riesgo Detectado': r.motivo,
        }))
      );
      XLSX.utils.book_append_sheet(wb, ws2, 'Alertas_Sin_Cobertura');
    }
    XLSX.writeFile(wb, `Base_Asegurados_Preven_${periodo}.xlsx`);
  };

  const diferenciaEnVivo =
    resumen && montoFactura
      ? Number((Number(montoFactura) - resumen.montoCoreCalculado).toFixed(2))
      : 0;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 font-sans">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#0065b0]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-blue-600">
              Conciliación Automática de Seguros · MP07
            </p>
            <h1 className="text-lg font-black text-slate-900">
              Aseguradora Prevén — Padrón Automático y Control de Cobertura
            </h1>
            <p className="text-xs text-slate-500">
              Elimina el armado manual de la base (&gt;$1M/mes) y detecta siniestros sin cobertura en tiempo real desde PostgreSQL.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Recalcular Base Viva</span>
          </button>
          <button
            type="button"
            onClick={handleExportBasePreven}
            disabled={!resumen}
            className="px-4 py-2 rounded-xl bg-[#43af37] hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Layout Prevén (.xlsx)</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPIs */}
      {resumen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-black uppercase text-slate-500">Asegurados Activos (Core)</div>
            <div className="text-2xl font-black text-[#0065b0] font-mono mt-1">
              {resumen.totalAseguradosCore.toLocaleString('es-MX')}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {resumen.aseguradosDvs.toLocaleString('es-MX')} DVs + {resumen.aseguradosCreditos.toLocaleString('es-MX')} Créditos vigentes
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-black uppercase text-slate-500">Prima Mensual Calculada</div>
            <div className="text-2xl font-black text-slate-900 font-mono mt-1">
              {formatMoney(resumen.montoCoreCalculado)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Tarifa base: {formatMoney(resumen.primaUnitaria)} / asegurado
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-black uppercase text-slate-500">Alertas Riesgo Sin Cobertura</div>
            <div
              className={`text-2xl font-black font-mono mt-1 ${
                resumen.sinCoberturaCount > 0 ? 'text-rose-600' : 'text-[#43af37]'
              }`}
            >
              {resumen.sinCoberturaCount} registros
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Saldo expuesto: <strong className="font-mono">{formatMoney(resumen.saldoExpuestoTotal)}</strong>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-black uppercase text-slate-500">Diferencia vs Factura Prevén</div>
            <div
              className={`text-2xl font-black font-mono mt-1 ${
                Math.abs(diferenciaEnVivo) < 1 ? 'text-[#43af37]' : 'text-amber-600'
              }`}
            >
              {formatMoney(diferenciaEnVivo)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {Math.abs(diferenciaEnVivo) < 1 ? 'Cuadre exacto al centavo' : 'Requiere nota de crédito Prevén'}
            </div>
          </div>
        </div>
      )}

      {/* Conciliación Mensual + Tabla por Sucursal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleGuardarConciliacion}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3.5 text-xs"
        >
          <div>
            <h2 className="text-sm font-black text-slate-900">Conciliar Factura Mensual Prevén</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Compara lo facturado por Prevén contra la base viva de PostgreSQL y guarda la bitácora oficial.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Periodo (AAAA-MM)</label>
              <input
                type="month"
                required
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Asegurados Factura Prevén</label>
              <input
                type="number"
                required
                value={aseguradosFactura}
                onChange={(e) => setAseguradosFactura(e.target.value)}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500">Importe Facturado por Prevén (MXN)</label>
            <input
              type="number"
              step="0.01"
              required
              value={montoFactura}
              onChange={(e) => setMontoFactura(e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500">Notas / Folio de Factura</label>
            <textarea
              rows={2}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej. Factura Prevén #PRV-99210 validada contra cierre quincena..."
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <button
            type="submit"
            disabled={saving || !resumen}
            className="w-full py-2.5 bg-[#0065b0] hover:bg-blue-800 text-white font-black rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Guardando en Base de Datos...' : 'Guardar Conciliación Oficial'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0065b0]" />
              <span>Desglose de Asegurados por Sucursal ({porSucursal.length})</span>
            </h2>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              PostgreSQL en Vivo
            </span>
          </div>
          <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Sucursal</th>
                  <th className="py-2.5 px-3 text-right">DVs Activas</th>
                  <th className="py-2.5 px-3 text-right">Créditos Vigentes</th>
                  <th className="py-2.5 px-3 text-right">Total Asegurados</th>
                  <th className="py-2.5 px-3 text-right">Prima Estimada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {porSucursal.map((s) => (
                  <tr key={s.sucursal} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-bold text-slate-800">{s.sucursal}</td>
                    <td className="py-2 px-3 font-mono text-right">{s.dvs}</td>
                    <td className="py-2 px-3 font-mono text-right">{s.creditos}</td>
                    <td className="py-2 px-3 font-mono font-black text-right text-[#0065b0]">{s.totalAsegurados}</td>
                    <td className="py-2 px-3 font-mono font-bold text-right">{formatMoney(s.primaEstimada)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Alertas de Riesgo Sin Cobertura */}
      {riesgos.length > 0 && (
        <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-5 space-y-3">
          <div className="flex items-center gap-2 text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h2 className="text-sm font-black">
              Expedientes en Riesgo de Siniestro Sin Cobertura ({riesgos.length})
            </h2>
          </div>
          <div className="overflow-x-auto bg-white rounded-xl border border-rose-200">
            <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
              <thead className="bg-rose-50 text-rose-900 uppercase text-[10px] font-bold border-b border-rose-200">
                <tr>
                  <th className="py-2 px-3">Tipo</th>
                  <th className="py-2 px-3">Referencia</th>
                  <th className="py-2 px-3">Nombre</th>
                  <th className="py-2 px-3">Sucursal</th>
                  <th className="py-2 px-3 text-right">Saldo Expuesto</th>
                  <th className="py-2 px-3">Hallazgo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {riesgos.map((r, idx) => (
                  <tr key={`${r.referencia}-${idx}`}>
                    <td className="py-2 px-3 font-black text-[10px] text-rose-700">{r.tipo}</td>
                    <td className="py-2 px-3 font-mono font-bold">{r.referencia}</td>
                    <td className="py-2 px-3 font-bold text-slate-800">{r.nombre}</td>
                    <td className="py-2 px-3">{r.sucursal}</td>
                    <td className="py-2 px-3 font-mono font-bold text-right text-rose-700">{formatMoney(r.saldoExpuesto)}</td>
                    <td className="py-2 px-3 text-slate-600">{r.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Historial Conciliaciones Guardadas */}
      {historial.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0065b0]" />
            <span>Histórico de Conciliaciones Prevén Guardadas ({historial.length})</span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2 px-3">Periodo</th>
                  <th className="py-2 px-3 text-right">Asegurados Core</th>
                  <th className="py-2 px-3 text-right">Asegurados Factura</th>
                  <th className="py-2 px-3 text-right">Monto Core</th>
                  <th className="py-2 px-3 text-right">Monto Factura</th>
                  <th className="py-2 px-3 text-right">Diferencia</th>
                  <th className="py-2 px-3 text-center">Estatus</th>
                  <th className="py-2 px-3">Notas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historial.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 px-3 font-mono font-black text-blue-700">{h.periodo}</td>
                    <td className="py-2 px-3 font-mono text-right">{h.aseguradosCore}</td>
                    <td className="py-2 px-3 font-mono text-right">{h.aseguradosFactura}</td>
                    <td className="py-2 px-3 font-mono text-right">{formatMoney(h.montoCore)}</td>
                    <td className="py-2 px-3 font-mono text-right font-bold">{formatMoney(h.montoFactura)}</td>
                    <td className="py-2 px-3 font-mono text-right font-bold">{formatMoney(h.diferencia)}</td>
                    <td className="py-2 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          h.estatus === 'CONCILIADO'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-[#7a4602]'
                        }`}
                      >
                        {h.estatus}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-500">{h.notas || '-'}</td>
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
