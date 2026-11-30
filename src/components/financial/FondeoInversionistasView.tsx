'use client';

import React, { useEffect, useState } from 'react';
import {
  Landmark,
  Users,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock,
  TrendingUp,
  RotateCcw,
  BadgeCheck,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { formatMoney } from '@/lib/utils/formatters';

interface InversionistaRow {
  id: string;
  clave: string;
  nombre: string;
  rfc: string;
  email: string;
  telefono: string;
  banco: string;
  clabe: string;
  estatus: string;
  pagares: PagareRow[];
}

interface PagareRow {
  id: string;
  folio: string;
  inversionistaId: string;
  inversionista?: {
    id: string;
    clave: string;
    nombre: string;
    rfc: string;
    banco: string;
    clabe: string;
  };
  capital: number;
  tasaAnual: number;
  plazoDias: number;
  fechaInicio: string;
  fechaVencimiento: string;
  interesGenerado: number;
  retencionIsr: number;
  totalPagar: number;
  estatus: string;
  renovacionAuto: boolean;
  notas: string;
}

interface FondeoKpis {
  inversionistasActivos: number;
  pagaresVigentes: number;
  totalPagares: number;
  capitalFondeadoActivo: number;
  interesMensualEstimado: number;
  tasaPromedioPonderada: number;
  proximosVencer15dCount: number;
  montoProximosVencer15d: number;
}

export default function FondeoInversionistasView() {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<FondeoKpis | null>(null);
  const [inversionistas, setInversionistas] = useState<InversionistaRow[]>([]);
  const [pagares, setPagares] = useState<PagareRow[]>([]);
  const [activeTab, setActiveTab] = useState<'pagares' | 'inversionistas'>('pagares');
  const [toast, setToast] = useState<string | null>(null);

  // Form Nuevo Pagaré
  const [showNewPagare, setShowNewPagare] = useState(false);
  const [formPagare, setFormPagare] = useState({
    inversionistaId: '',
    capital: '1000000',
    tasaAnual: '14.5',
    plazoDias: '90',
    fechaInicio: new Date().toISOString().slice(0, 10),
    notas: '',
  });

  // Form Nuevo Inversionista
  const [showNewInv, setShowNewInv] = useState(false);
  const [formInv, setFormInv] = useState({
    nombre: '',
    rfc: '',
    email: '',
    telefono: '',
    banco: 'BBVA México',
    clabe: '',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/fondeo', { cache: 'no-store' });
      const data = await res.json();
      if (data.ok) {
        setKpis(data.kpis);
        setInversionistas(data.inversionistas || []);
        setPagares(data.pagares || []);
        if (!formPagare.inversionistaId && data.inversionistas?.[0]?.id) {
          setFormPagare((prev) => ({ ...prev, inversionistaId: data.inversionistas[0].id }));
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

  const handleCreatePagare = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/fondeo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'CREATE_PAGARE',
        ...formPagare,
        capital: Number(formPagare.capital),
        tasaAnual: Number(formPagare.tasaAnual),
        plazoDias: Number(formPagare.plazoDias),
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setShowNewPagare(false);
      notify(`Pagaré ${data.pagare.folio} emitido y guardado en PostgreSQL.`);
      await loadData();
    } else {
      alert(data.error || 'Error emitiendo pagaré.');
    }
  };

  const handleCreateInv = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/fondeo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'CREATE_INVERSIONISTA',
        ...formInv,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setShowNewInv(false);
      setFormInv({ nombre: '', rfc: '', email: '', telefono: '', banco: 'BBVA México', clabe: '' });
      notify(`Inversionista ${data.inversionista.clave} — ${data.inversionista.nombre} registrado en Core.`);
      await loadData();
    } else {
      alert(data.error || 'Error registrando inversionista.');
    }
  };

  const handlePagareAction = async (pagareId: string, action: 'RENOVAR' | 'LIQUIDAR', capitalizarInteres = false) => {
    const res = await fetch('/api/fondeo', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pagareId, action, capitalizarInteres }),
    });
    const data = await res.json();
    if (data.ok) {
      notify(
        action === 'RENOVAR'
          ? `Pagaré renovado automáticamente. Nuevo folio activo: ${data.nuevo?.folio}.`
          : 'Pagaré liquidado correctamente en PostgreSQL.'
      );
      await loadData();
    }
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    const wsPagares = XLSX.utils.json_to_sheet(
      pagares.map((p) => ({
        Folio: p.folio,
        Inversionista: p.inversionista?.nombre || '',
        Capital: p.capital,
        'Tasa Anual (%)': p.tasaAnual,
        'Plazo (Días)': p.plazoDias,
        Inicio: p.fechaInicio,
        Vencimiento: p.fechaVencimiento,
        'Interés Bruto': p.interesGenerado,
        'Retención ISR': p.retencionIsr,
        'Total a Pagar': p.totalPagar,
        Estatus: p.estatus,
      }))
    );
    XLSX.utils.book_append_sheet(wb, wsPagares, 'Pagares_Fondeo');
    XLSX.writeFile(wb, `Fondeo_Inversionistas_LanAhora_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 font-sans">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-center text-[#7a4602]">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[#7a4602]">
              Sustitución de Syscap · Decisión de Dirección A5 / MP07
            </p>
            <h1 className="text-lg font-black text-slate-900">
              Fondeo, Inversionistas y Pagarés — Core Financiera LanAhora
            </h1>
            <p className="text-xs text-slate-500">
              Control nativo de inversionistas, pagarés, cálculo de intereses, retención ISR, renovaciones y vencimientos en PostgreSQL.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewInv(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>+ Inversionista</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNewPagare(true)}
            className="px-3.5 py-2 rounded-xl bg-[#0065b0] hover:bg-blue-800 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Emitir Pagaré</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-[#43af37] hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Exportar Excel</span>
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
      {kpis && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-black uppercase text-slate-500">Capital Fondeado Activo</div>
            <div className="text-2xl font-black text-[#0065b0] font-mono mt-1">
              {formatMoney(kpis.capitalFondeadoActivo)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {kpis.pagaresVigentes} pagarés vigentes · {kpis.inversionistasActivos} inversionistas
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-black uppercase text-slate-500">Costo Financiero Mensual</div>
            <div className="text-2xl font-black text-slate-900 font-mono mt-1">
              {formatMoney(kpis.interesMensualEstimado)}
            </div>
            <div className="text-[11px] text-emerald-700 font-bold mt-0.5 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              <span>Tasa Ponderada: {kpis.tasaPromedioPonderada}% anual</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-black uppercase text-slate-500">Vencimientos Próximos (≤15 días)</div>
            <div className="text-2xl font-black text-amber-600 font-mono mt-1">
              {kpis.proximosVencer15dCount} pagarés
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Total a renovar/liquidar: <strong className="font-mono">{formatMoney(kpis.montoProximosVencer15d)}</strong>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
            <div className="text-[10px] font-black uppercase text-slate-500">Estatus Migración Syscap</div>
            <div className="text-sm font-black text-[#43af37] mt-1 flex items-center gap-1.5">
              <BadgeCheck className="w-5 h-5" />
              <span>100% Nativo en PostgreSQL</span>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="mt-2 text-[11px] font-bold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Sincronizar Cartera</span>
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex p-1 bg-slate-200/80 rounded-xl border border-slate-300/60 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('pagares')}
          className={`px-4 py-1.5 rounded-lg transition cursor-pointer ${
            activeTab === 'pagares' ? 'bg-white text-[#0065b0] shadow-2xs font-black' : 'text-slate-600'
          }`}
        >
          Cartera de Pagarés ({pagares.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inversionistas')}
          className={`px-4 py-1.5 rounded-lg transition cursor-pointer ${
            activeTab === 'inversionistas' ? 'bg-white text-[#0065b0] shadow-2xs font-black' : 'text-slate-600'
          }`}
        >
          Padrón de Inversionistas ({inversionistas.length})
        </button>
      </div>

      {/* Table: Pagarés */}
      {activeTab === 'pagares' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-3.5">Folio Pagaré</th>
                  <th className="py-3 px-3.5">Inversionista</th>
                  <th className="py-3 px-3.5 text-right">Capital</th>
                  <th className="py-3 px-3.5 text-center">Tasa / Plazo</th>
                  <th className="py-3 px-3.5">Vigencia</th>
                  <th className="py-3 px-3.5 text-right">Interés Neto</th>
                  <th className="py-3 px-3.5 text-right">Total a Pagar</th>
                  <th className="py-3 px-3.5 text-center">Estatus</th>
                  <th className="py-3 px-3.5 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagares.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3.5 font-mono font-black text-[#0065b0]">{p.folio}</td>
                    <td className="py-2.5 px-3.5">
                      <div className="font-bold text-slate-900">{p.inversionista?.nombre}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {p.inversionista?.clave} · {p.inversionista?.banco}
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 font-mono font-bold text-right text-slate-900">
                      {formatMoney(p.capital)}
                    </td>
                    <td className="py-2.5 px-3.5 text-center font-mono">
                      <span className="font-black text-emerald-700">{p.tasaAnual}%</span> · {p.plazoDias}d
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-600">
                      {p.fechaInicio} → <strong className="text-slate-900">{p.fechaVencimiento}</strong>
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-right text-emerald-700 font-bold">
                      {formatMoney(p.interesGenerado - p.retencionIsr)}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono font-black text-right text-slate-900">
                      {formatMoney(p.totalPagar)}
                    </td>
                    <td className="py-2.5 px-3.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          p.estatus === 'VIGENTE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.estatus === 'RENOVADO'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.estatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-center">
                      {p.estatus === 'VIGENTE' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePagareAction(p.id, 'RENOVAR', false)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                            title="Renovar capital por el mismo plazo"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Renovar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePagareAction(p.id, 'LIQUIDAR')}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                          >
                            Liquidar
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">Cerrado</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Table: Inversionistas */}
      {activeTab === 'inversionistas' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-3.5">Clave</th>
                  <th className="py-3 px-3.5">Nombre / Razón Social</th>
                  <th className="py-3 px-3.5">RFC</th>
                  <th className="py-3 px-3.5">Banco / CLABE</th>
                  <th className="py-3 px-3.5 text-right">Pagarés Vigentes</th>
                  <th className="py-3 px-3.5 text-right">Capital Activo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inversionistas.map((inv) => {
                  const activos = (inv.pagares || []).filter((p) => p.estatus === 'VIGENTE');
                  const capActivo = activos.reduce((acc, p) => acc + p.capital, 0);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3.5 font-mono font-black text-[#0065b0]">{inv.clave}</td>
                      <td className="py-2.5 px-3.5 font-bold text-slate-900">{inv.nombre}</td>
                      <td className="py-2.5 px-3.5 font-mono text-slate-600">{inv.rfc || '-'}</td>
                      <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-600">
                        {inv.banco} · {inv.clabe || 'Sin CLABE'}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-right font-bold">{activos.length}</td>
                      <td className="py-2.5 px-3.5 font-mono text-right font-black text-slate-900">
                        {formatMoney(capActivo)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Emitir Pagaré */}
      {showNewPagare && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreatePagare} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0065b0]" />
              <span>Emitir Nuevo Pagaré de Fondeo</span>
            </h3>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Inversionista *</label>
              <select
                required
                value={formPagare.inversionistaId}
                onChange={(e) => setFormPagare({ ...formPagare, inversionistaId: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                {inversionistas.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.clave} · {i.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Capital (MXN) *</label>
                <input
                  type="number"
                  required
                  min="10000"
                  value={formPagare.capital}
                  onChange={(e) => setFormPagare({ ...formPagare, capital: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Tasa Anual (%) *</label>
                <input
                  type="number"
                  step="0.25"
                  required
                  value={formPagare.tasaAnual}
                  onChange={(e) => setFormPagare({ ...formPagare, tasaAnual: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Plazo (Días)</label>
                <select
                  value={formPagare.plazoDias}
                  onChange={(e) => setFormPagare({ ...formPagare, plazoDias: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="30">30 días</option>
                  <option value="60">60 días</option>
                  <option value="90">90 días</option>
                  <option value="180">180 días</option>
                  <option value="360">360 días</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Fecha Inicio</label>
                <input
                  type="date"
                  required
                  value={formPagare.fechaInicio}
                  onChange={(e) => setFormPagare({ ...formPagare, fechaInicio: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewPagare(false)}
                className="flex-1 py-2 bg-slate-100 rounded-xl font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-[#0065b0] text-white rounded-xl font-black cursor-pointer"
              >
                Emitir y Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Nuevo Inversionista */}
      {showNewInv && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreateInv} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3 text-xs">
            <h3 className="text-sm font-black text-slate-900">Alta de Inversionista</h3>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Nombre o Razón Social *</label>
              <input
                type="text"
                required
                value={formInv.nombre}
                onChange={(e) => setFormInv({ ...formInv, nombre: e.target.value })}
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">RFC</label>
                <input
                  type="text"
                  value={formInv.rfc}
                  onChange={(e) => setFormInv({ ...formInv, rfc: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Teléfono</label>
                <input
                  type="text"
                  value={formInv.telefono}
                  onChange={(e) => setFormInv({ ...formInv, telefono: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Banco</label>
                <input
                  type="text"
                  value={formInv.banco}
                  onChange={(e) => setFormInv({ ...formInv, banco: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">CLABE 18 dígitos</label>
                <input
                  type="text"
                  maxLength={18}
                  value={formInv.clabe}
                  onChange={(e) => setFormInv({ ...formInv, clabe: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewInv(false)}
                className="flex-1 py-2 bg-slate-100 rounded-xl font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-[#0065b0] text-white rounded-xl font-black cursor-pointer"
              >
                Guardar Inversionista
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
