'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Search,
  FileSpreadsheet,
  Eye,
  Plus,
  X,
  CheckCircle2,
  XCircle,
  PauseCircle,
  DollarSign,
  Landmark,
  Layers,
  Calculator,
  AlertTriangle,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { INITIAL_CREDITOS_INDIVIDUALES } from '@/lib/data/financialData';
import { CreditoIndividualDetalle } from '@/types/financial';
import { formatMoney } from '@/lib/utils/formatters';

interface Props {
  initialTab?: 'cartera' | 'prospectos' | 'matriz';
}

const MATRIZ_CORTES = ['23/08', '08/09', '23/09', '08/10', '23/10', '08/11', '23/11'];

const INITIAL_MATRIZ_PAGOS = [
  { noDist: 1002, nombre: 'BERTHA ALICIA TELLO LARA', sucursal: 'SALTILLO', coordinador: 'MARÍA GUADALUPE AGUILERA', cortes: ['P18', 'P18', 'P18', 'P18', 'P18', 'P18', 'VIG'], saldo: 59811.99 },
  { noDist: 1012, nombre: 'OLGA ALICIA HERRERA ARÉVALO', sucursal: 'SALTILLO', coordinador: 'MARÍA GUADALUPE AGUILERA', cortes: ['P16', 'P18', 'P16', 'P16', 'P18', 'P16', 'VIG'], saldo: 82450.00 },
  { noDist: 1003, nombre: 'LUCERO ESCAMILLA ORDOÑEZ', sucursal: 'GÓMEZ PALACIO', coordinador: 'ALBERTO PONCE DURAN', cortes: ['P14', 'P14', 'ATR', 'P12', 'P14', 'P14', 'VIG'], saldo: 44120.50 },
  { noDist: 1015, nombre: 'SANDRA ELENA GUTIÉRREZ RÍOS', sucursal: 'TORREÓN', coordinador: 'ALBERTO PONCE DURAN', cortes: ['P16', 'P16', 'P14', 'P16', 'P16', 'ATR', 'ATR'], saldo: 68900.00 },
  { noDist: 1044, nombre: 'MARCELA VÁZQUEZ MEDINA', sucursal: 'MONCLOVA', coordinador: 'ROBERTO HERNÁNDEZ', cortes: ['P10', 'ATR', 'ATR', 'LEG', 'LEG', 'LEG', 'LEG'], saldo: 112400.00 },
];

export default function CreditosIndividualesView({ initialTab = 'cartera' }: Props) {
  const [activeTab, setActiveTab] = useState<'cartera' | 'prospectos' | 'matriz'>(initialTab);
  const [creditos, setCreditos] = useState<CreditoIndividualDetalle[]>(INITIAL_CREDITOS_INDIVIDUALES);

  useEffect(() => {
    fetch('/api/financial/data?module=creditos', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.creditos) && json.creditos.length > 0) {
          setCreditos(json.creditos);
        }
      })
      .catch(() => {});
  }, []);
  const [search, setSearch] = useState('');
  const [sucursalFilter, setSucursalFilter] = useState('TODAS');
  const [estatusFilter, setEstatusFilter] = useState('TODOS');
  const [selectedCredito, setSelectedCredito] = useState<CreditoIndividualDetalle | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // Actions inside Credit Detail modal (creditodetalle.aspx parity)
  const [abonoMonto, setAbonoMonto] = useState('');
  const [nuevaClabe, setNuevaClabe] = useState('');
  const [nuevoBanco, setNuevoBanco] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // New Individual Credit form (creditoIndividual.aspx parity)
  const [newForm, setNewForm] = useState({
    clienteNombre: '',
    noDist: '1002',
    sucursal: 'SALTILLO',
    producto: 'VALE DE DINERO 12Q',
    capital: '5000',
    plazos: '12',
    tipoDesembolso: 'STP_SPEI' as CreditoIndividualDetalle['tipoDesembolso'],
    clabe: '012078015488920111',
    banco: 'BBVA México',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const filteredCreditos = useMemo(() => {
    return creditos.filter((c) => {
      if (activeTab === 'prospectos' && c.estatus !== 'PROSPECTO') return false;
      if (activeTab === 'cartera' && c.estatus === 'PROSPECTO') return false;
      if (sucursalFilter !== 'TODAS' && c.sucursal !== sucursalFilter) return false;
      if (estatusFilter !== 'TODOS' && c.estatus !== estatusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.creditoId.toLowerCase().includes(q) ||
          c.noVale.toLowerCase().includes(q) ||
          c.clienteNombre.toLowerCase().includes(q) ||
          c.distribuidorNombre.toLowerCase().includes(q) ||
          String(c.noDist).includes(q)
        );
      }
      return true;
    });
  }, [creditos, activeTab, sucursalFilter, estatusFilter, search]);

  const totals = useMemo(() => {
    return filteredCreditos.reduce(
      (acc, c) => ({
        capital: acc.capital + c.capital,
        importeTotal: acc.importeTotal + c.importeTotal,
        saldoActual: acc.saldoActual + c.saldoActual,
        saldoAtrasado: acc.saldoAtrasado + c.saldoAtrasado,
      }),
      { capital: 0, importeTotal: 0, saldoActual: 0, saldoAtrasado: 0 }
    );
  }, [filteredCreditos]);

  const updateCredito = (id: string, patch: Partial<CreditoIndividualDetalle>, msg: string) => {
    setCreditos((prev) => prev.map((c) => (c.creditoId === id ? { ...c, ...patch } : c)));
    setSelectedCredito((prev) => (prev && prev.creditoId === id ? { ...prev, ...patch } : prev));
    notify(msg);
  };

  const handleApplyAbonoIndividual = () => {
    if (!selectedCredito) return;
    const monto = Number(abonoMonto);
    if (!monto || monto <= 0) return;
    const nuevoAbonos = selectedCredito.abonos + monto;
    const nuevoSaldo = Math.max(0, selectedCredito.saldoActual - monto);
    const nuevoAtraso = Math.max(0, selectedCredito.saldoAtrasado - monto);
    updateCredito(
      selectedCredito.creditoId,
      {
        abonos: nuevoAbonos,
        saldoActual: nuevoSaldo,
        saldoAtrasado: nuevoAtraso,
        diasAtraso: nuevoAtraso === 0 ? 0 : selectedCredito.diasAtraso,
        estatus: nuevoSaldo === 0 ? 'LIQUIDADO' : nuevoAtraso === 0 ? 'ACTIVO' : selectedCredito.estatus,
      },
      `Abono individual de ${formatMoney(monto)} aplicado al crédito ${selectedCredito.creditoId}.`
    );
    setAbonoMonto('');
  };

  const handleCreateIndividual = (e: React.FormEvent) => {
    e.preventDefault();
    const cap = Number(newForm.capital) || 5000;
    const pl = Number(newForm.plazos) || 12;
    const interes = cap * 0.45;
    const iva = interes * 0.16;
    const seguro = pl * 24;
    const total = cap + interes + iva + seguro;
    const nuevo: CreditoIndividualDetalle = {
      creditoId: `CR-${Math.floor(948300 + Math.random() * 900)}`,
      contratoId: Number(newForm.noDist) * 100 + 1,
      noVale: `IND-${Math.floor(10000 + Math.random() * 89999)}`,
      noDist: Number(newForm.noDist) || 1002,
      distribuidorNombre: 'BERTHA ALICIA TELLO LARA',
      personaId: Math.floor(14200 + Math.random() * 500),
      clienteNombre: newForm.clienteNombre.toUpperCase() || 'CLIENTE NUEVO',
      sucursal: newForm.sucursal,
      coordinador: 'MARÍA GUADALUPE AGUILERA',
      producto: newForm.producto,
      clasificacion: 'VALE DE DINERO',
      capital: cap,
      interes,
      seguro,
      iva,
      importeTotal: total,
      abonos: 0,
      saldoActual: total,
      saldoAtrasado: 0,
      diasAtraso: 0,
      plazos: pl,
      plazosPagados: 0,
      cuotaQuincenal: total / pl,
      tipoDesembolso: newForm.tipoDesembolso,
      estatus: 'PROSPECTO',
      fechaRegistro: new Date().toLocaleDateString('es-MX'),
      fechaDesembolso: 'PENDIENTE',
      fechaPrimerPago: '08/12/2026',
      pagareEstatus: 'PENDIENTE',
      clabeDesembolso: newForm.clabe,
      bancoDesembolso: newForm.banco,
    };
    setCreditos((prev) => [nuevo, ...prev]);
    setIsNewModalOpen(false);
    setActiveTab('prospectos');
    notify(`Crédito prospecto ${nuevo.creditoId} generado correctamente.`);
  };

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredCreditos.map((c) => ({
        CreditoID: c.creditoId,
        Vale: c.noVale,
        NoDist: c.noDist,
        Distribuidora: c.distribuidorNombre,
        Cliente: c.clienteNombre,
        Sucursal: c.sucursal,
        Producto: c.producto,
        Capital: c.capital,
        Total: c.importeTotal,
        Abonos: c.abonos,
        SaldoActual: c.saldoActual,
        SaldoAtrasado: c.saldoAtrasado,
        DiasAtraso: c.diasAtraso,
        Estatus: c.estatus,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Cartera_Individual');
    XLSX.writeFile(wb, `Cartera_Creditos_Individuales_${activeTab}.xlsx`);
  };

  const getLiquidacionAnticipada = (c: CreditoIndividualDetalle) => {
    const capitalRestante = Math.max(0, c.capital - (c.capital / c.plazos) * c.plazosPagados);
    const interesDevengado = (c.interes / c.plazos) * 1.25;
    const ahorro = Math.max(0, c.saldoActual - (capitalRestante + interesDevengado));
    return { montoLiquidar: capitalRestante + interesDevengado, ahorro };
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            {activeTab === 'matriz' ? <Layers className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Créditos · listadocreditos / creditodetalle / matrizpagos
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              {activeTab === 'cartera'
                ? 'Cartera por Crédito Individual'
                : activeTab === 'prospectos'
                ? 'Créditos en Prospecto'
                : 'Matriz de Pagos por Corte Quincenal'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
            {[
              { id: 'cartera', label: 'Cartera Individual' },
              { id: 'prospectos', label: 'Prospectos' },
              { id: 'matriz', label: 'Matriz de Pagos' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeTab === t.id ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setIsNewModalOpen(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Crédito Individual</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {activeTab === 'matriz' ? (
        /* === MATRIZ DE PAGOS === */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Historial de Cumplimiento y Escala de Bonificación por Corte (Últimos 7 Cortes)
              </h3>
              <p className="text-[11px] text-slate-500">
                P18/P16/P14 = Pagado con % bonificación · VIG = Vigente por vencer · ATR = Atraso · LEG = Turnado a Legal
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left">#DV</th>
                  <th className="px-3 py-2.5 text-left">Distribuidora</th>
                  <th className="px-3 py-2.5 text-left">Sucursal / Coord</th>
                  {MATRIZ_CORTES.map((c) => (
                    <th key={c} className="px-2.5 py-2.5 text-center font-mono">Corte {c}</th>
                  ))}
                  <th className="px-3 py-2.5 text-right">Saldo Actual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {INITIAL_MATRIZ_PAGOS.map((row) => (
                  <tr key={row.noDist} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-bold text-blue-700">#{row.noDist}</td>
                    <td className="px-3 py-2 font-bold text-slate-800">{row.nombre}</td>
                    <td className="px-3 py-2 text-slate-500">
                      <span className="font-semibold text-slate-700">{row.sucursal}</span> · {row.coordinador}
                    </td>
                    {row.cortes.map((st, i) => {
                      const cls = st.startsWith('P18') || st.startsWith('P16')
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : st.startsWith('P')
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : st === 'VIG'
                        ? 'bg-slate-100 text-slate-700 border-slate-200'
                        : st === 'ATR'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200';
                      return (
                        <td key={i} className="px-2 py-2 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-md border font-mono text-[10px] font-extrabold ${cls}`}>
                            {st}
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">{formatMoney(row.saldo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Capital Colocado</p>
              <p className="text-xl font-black font-mono text-slate-900 mt-1">{formatMoney(totals.capital)}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Importe Total Cartera</p>
              <p className="text-xl font-black font-mono text-blue-700 mt-1">{formatMoney(totals.importeTotal)}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Saldo Actual Pendiente</p>
              <p className="text-xl font-black font-mono text-emerald-700 mt-1">{formatMoney(totals.saldoActual)}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Saldo Vencido / Mora</p>
              <p className="text-xl font-black font-mono text-rose-600 mt-1">{formatMoney(totals.saldoAtrasado)}</p>
            </div>
          </div>

          {/* Filters Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar CréditoID, Vale, Cliente o #DV..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={sucursalFilter}
              onChange={(e) => setSucursalFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="TODAS">Todas las Sucursales</option>
              <option value="SALTILLO">SALTILLO</option>
              <option value="GÓMEZ PALACIO">GÓMEZ PALACIO</option>
              <option value="TORREÓN">TORREÓN</option>
              <option value="MONCLOVA">MONCLOVA</option>
            </select>
            {activeTab === 'cartera' && (
              <select
                value={estatusFilter}
                onChange={(e) => setEstatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="TODOS">Todos los Estatus</option>
                <option value="ACTIVO">ACTIVO</option>
                <option value="EN_MORA">EN MORA</option>
                <option value="SUSPENDIDO">SUSPENDIDO</option>
                <option value="LIQUIDADO">LIQUIDADO</option>
                <option value="CANCELADO">CANCELADO</option>
              </select>
            )}
          </div>

          {/* Data Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Crédito / Vale</th>
                    <th className="px-3 py-2.5 text-left">Cliente Final</th>
                    <th className="px-3 py-2.5 text-left">Distribuidora</th>
                    <th className="px-3 py-2.5 text-left">Producto</th>
                    <th className="px-3 py-2.5 text-right">Capital</th>
                    <th className="px-3 py-2.5 text-right">Saldo Actual</th>
                    <th className="px-3 py-2.5 text-right">Atraso</th>
                    <th className="px-3 py-2.5 text-center">Plazos</th>
                    <th className="px-3 py-2.5 text-center">Estatus</th>
                    <th className="px-3 py-2.5 text-right sticky right-0 bg-slate-100">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCreditos.map((c) => (
                    <tr key={c.creditoId} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono">
                        <div className="font-bold text-slate-900">{c.creditoId}</div>
                        <div className="text-[10px] text-slate-500">{c.noVale}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-bold text-slate-800">{c.clienteNombre}</div>
                        <div className="text-[10px] text-slate-500">{c.sucursal}</div>
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-mono font-bold text-blue-700">#{c.noDist}</span>{' '}
                        <span className="text-slate-700">{c.distribuidorNombre}</span>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{c.producto}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatMoney(c.capital)}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">{formatMoney(c.saldoActual)}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-rose-600">
                        {c.saldoAtrasado > 0 ? `${formatMoney(c.saldoAtrasado)} (${c.diasAtraso}d)` : '—'}
                      </td>
                      <td className="px-3 py-2 text-center font-mono">
                        {c.plazosPagados}/{c.plazos}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            c.estatus === 'ACTIVO'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : c.estatus === 'PROSPECTO'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : c.estatus === 'EN_MORA'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : c.estatus === 'SUSPENDIDO'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {c.estatus}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right sticky right-0 bg-white">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCredito(c);
                            setNuevaClabe(c.clabeDesembolso);
                            setNuevoBanco(c.bancoDesembolso);
                          }}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Gestionar</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Credit Detail Modal (creditodetalle.aspx parity) */}
      {selectedCredito && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-slate-400">Gestión Integral de Crédito · creditodetalle</p>
                <h3 className="text-sm font-black text-slate-900">
                  {selectedCredito.creditoId} · {selectedCredito.clienteNombre} ({selectedCredito.estatus})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCredito(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Capital</p>
                  <p className="text-base font-black font-mono">{formatMoney(selectedCredito.capital)}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Saldo Actual</p>
                  <p className="text-base font-black font-mono text-blue-700">{formatMoney(selectedCredito.saldoActual)}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Cuota Quincenal</p>
                  <p className="text-base font-black font-mono">{formatMoney(selectedCredito.cuotaQuincenal)}</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-[10px] font-bold uppercase text-emerald-700">Liquidación Anticipada Hoy</p>
                  <p className="text-base font-black font-mono text-emerald-800">
                    {formatMoney(getLiquidacionAnticipada(selectedCredito).montoLiquidar)}
                  </p>
                  <p className="text-[10px] text-emerald-700">
                    Ahorro: {formatMoney(getLiquidacionAnticipada(selectedCredito).ahorro)}
                  </p>
                </div>
              </div>

              {/* Operational Actions Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Abono Individual */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <h4 className="font-extrabold text-slate-800 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-600" /> Aplicar Abono Individual (Caja)
                  </h4>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Monto MXN"
                      value={abonoMonto}
                      onChange={(e) => setAbonoMonto(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleApplyAbonoIndividual}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>

                {/* Cambio de Desembolso / CLABE */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <h4 className="font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-blue-600" /> Cambio de Cuenta / CLABE Desembolso
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={nuevoBanco}
                      onChange={(e) => setNuevoBanco(e.target.value)}
                      placeholder="Banco"
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={nuevaClabe}
                      onChange={(e) => setNuevaClabe(e.target.value)}
                      placeholder="CLABE 18 dígitos"
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateCredito(
                        selectedCredito.creditoId,
                        { bancoDesembolso: nuevoBanco, clabeDesembolso: nuevaClabe },
                        `Datos de desembolso actualizados para ${selectedCredito.creditoId}.`
                      )
                    }
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold cursor-pointer"
                  >
                    Autorizar Cambio de Cuenta
                  </button>
                </div>
              </div>

              {/* Lifecycle State Buttons */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Acciones de Estatus del Crédito:
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateCredito(
                        selectedCredito.creditoId,
                        { estatus: 'ACTIVO', fechaDesembolso: new Date().toLocaleDateString('es-MX') },
                        `Crédito ${selectedCredito.creditoId} ACTIVADO.`
                      )
                    }
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Activar Crédito
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCredito(
                        selectedCredito.creditoId,
                        { estatus: 'SUSPENDIDO' },
                        `Crédito ${selectedCredito.creditoId} SUSPENDIDO preventivamente.`
                      )
                    }
                    className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PauseCircle className="w-3.5 h-3.5" /> Suspender
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCredito(
                        selectedCredito.creditoId,
                        { estatus: 'CANCELADO', saldoActual: 0, saldoAtrasado: 0 },
                        `Crédito ${selectedCredito.creditoId} CANCELADO.`
                      )
                    }
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancelar Crédito
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Individual Credit Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateIndividual}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-600" /> Alta de Crédito Individual (Prospecto)
              </h3>
              <button type="button" onClick={() => setIsNewModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-200 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-500">Nombre Completo del Cliente</label>
                <input
                  required
                  type="text"
                  value={newForm.clienteNombre}
                  onChange={(e) => setNewForm({ ...newForm, clienteNombre: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">No. Distribuidor</label>
                <input
                  type="number"
                  value={newForm.noDist}
                  onChange={(e) => setNewForm({ ...newForm, noDist: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Sucursal</label>
                <select
                  value={newForm.sucursal}
                  onChange={(e) => setNewForm({ ...newForm, sucursal: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="SALTILLO">SALTILLO</option>
                  <option value="GÓMEZ PALACIO">GÓMEZ PALACIO</option>
                  <option value="TORREÓN">TORREÓN</option>
                  <option value="MONCLOVA">MONCLOVA</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Monto Capital (MXN)</label>
                <input
                  type="number"
                  value={newForm.capital}
                  onChange={(e) => setNewForm({ ...newForm, capital: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Plazo (Quincenas)</label>
                <input
                  type="number"
                  value={newForm.plazos}
                  onChange={(e) => setNewForm({ ...newForm, plazos: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-500">CLABE Interbancaria Desembolso</label>
                <input
                  type="text"
                  maxLength={18}
                  value={newForm.clabe}
                  onChange={(e) => setNewForm({ ...newForm, clabe: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setIsNewModalOpen(false)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                Registrar Crédito Prospecto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
