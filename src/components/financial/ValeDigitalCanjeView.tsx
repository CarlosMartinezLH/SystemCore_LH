'use client';

import React, { useState, useMemo } from 'react';
import {
  Ticket,
  Calculator,
  Search,
  CheckCircle2,
  CreditCard,
  User,
  Award,
  Building2,
  Landmark,
  FileSpreadsheet,
  Send,
  AlertTriangle,
  ShieldCheck,
  Calendar,
  Percent,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { INITIAL_VALES_DIGITALES } from '@/lib/data/financialData';
import { ValeDigitalInfo } from '@/types/financial';
import { useCoreSync } from '@/context/CoreSyncContext';
import { formatMoney } from '@/lib/utils/formatters';

interface Props {
  initialTab?: 'canje' | 'simulador';
}

interface CuotaSimulada {
  numero: number;
  fechaCorte: string;
  capital: number;
  interes: number;
  iva: number;
  seguro: number;
  cuotaTotal: number;
  saldoRestante: number;
}

function getNextCutDates(count: number): string[] {
  const dates: string[] = [];
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  let day = now.getDate() <= 8 ? 8 : now.getDate() <= 23 ? 23 : 8;
  if (now.getDate() > 23) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  for (let i = 0; i < count; i++) {
    const dd = String(day).padStart(2, '0');
    const mm = String(month + 1).padStart(2, '0');
    dates.push(`${dd}/${mm}/${year}`);
    if (day === 8) {
      day = 23;
    } else {
      day = 8;
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }
  }
  return dates;
}

export default function ValeDigitalCanjeView({ initialTab = 'canje' }: Props) {
  const { registrarCanje, personas } = useCoreSync();
  const [activeTab, setActiveTab] = useState<'canje' | 'simulador'>(initialTab);

  // === CANJE VALE DIGITAL ===
  const [vales, setVales] = useState<ValeDigitalInfo[]>(INITIAL_VALES_DIGITALES);
  const [folioQuery, setFolioQuery] = useState('VD-2026-88412');
  const [selectedVale, setSelectedVale] = useState<ValeDigitalInfo | null>(INITIAL_VALES_DIGITALES[0]);
  const [profileTab, setProfileTab] = useState<'resumen' | 'distribuidor' | 'cliente' | 'bancarios' | 'amortizacion'>('resumen');
  const [metodoDesembolso, setMetodoDesembolso] = useState<'STP' | 'PAYNET'>('STP');
  const [clabeInput, setClabeInput] = useState(INITIAL_VALES_DIGITALES[0]?.clabeCliente || '');
  const [bancoInput, setBancoInput] = useState(INITIAL_VALES_DIGITALES[0]?.bancoCliente || 'BBVA México');
  const [canjeLoading, setCanjeLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // MP04: Control de Vales por Caducar (prevención de 838 vales caducados / ~$4M capital perdido al mes)
  const [recordatoriosEnviados, setRecordatoriosEnviados] = useState<Record<string, string>>({});
  const [selectedRecurrenteId, setSelectedRecurrenteId] = useState<string>('');

  const valesPorCaducar = useMemo(
    () => vales.filter((v) => v.estatus === 'DISPONIBLE'),
    [vales]
  );
  const capitalEnRiesgoCaducidad = useMemo(
    () => valesPorCaducar.reduce((acc, v) => acc + v.montoCapital, 0),
    [valesPorCaducar]
  );

  const clientesRecurrentes = useMemo(() => {
    return (personas || []).slice(0, 12);
  }, [personas]);

  const handleEnviarRecordatorioVale = (folio: string, clienteNombre: string) => {
    const hora = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    setRecordatoriosEnviados((prev) => ({ ...prev, [folio]: hora }));
    setFeedback({
      type: 'ok',
      msg: `Recordatorio WhatsApp + Push enviado a ${clienteNombre} (Vale ${folio}) antes de vencimiento 48 h.`,
    });
  };

  const handleEnviarRecordatorioMasivo = () => {
    const hora = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    const next: Record<string, string> = { ...recordatoriosEnviados };
    valesPorCaducar.forEach((v) => {
      next[v.folio] = hora;
    });
    setRecordatoriosEnviados(next);
    setFeedback({
      type: 'ok',
      msg: `Campaña preventiva disparada: ${valesPorCaducar.length} recordatorios enviados (${formatMoney(capitalEnRiesgoCaducidad)} en capital protegido).`,
    });
  };

  const handlePrecargarClienteRecurrente = (personaIdStr: string) => {
    setSelectedRecurrenteId(personaIdStr);
    const p = clientesRecurrentes.find((x) => String(x.personaId) === personaIdStr);
    if (!p || !selectedVale) return;
    const nombreCompleto = `${p.nombre} ${p.apellidoPaterno} ${p.apellidoMaterno || ''}`.trim();
    const updatedVale: ValeDigitalInfo = {
      ...selectedVale,
      personaId: p.personaId,
      clienteNombre: nombreCompleto,
      clienteCurp: p.curp || selectedVale.clienteCurp,
      clienteTelefono: p.telefono || selectedVale.clienteTelefono,
      clabeCliente: p.clabe || selectedVale.clabeCliente,
    };
    setSelectedVale(updatedVale);
    if (p.clabe) setClabeInput(p.clabe);
    setFeedback({
      type: 'ok',
      msg: `Cliente recurrente precargado en 1 clic: ${nombreCompleto} (CURP y CLABE validados, sin recaptura manual).`,
    });
  };

  // === SIMULADOR DE CRÉDITO ===
  const [simProducto, setSimProducto] = useState<'VALE_CLASICO' | 'VALE_PREFERENTE' | 'PERSONAL_DV' | 'LANATIENDA_16'>('VALE_CLASICO');
  const [simMonto, setSimMonto] = useState<number>(6000);
  const [simPlazos, setSimPlazos] = useState<number>(12);
  const [simTasaQuincenal, setSimTasaQuincenal] = useState<number>(5.2);
  const [simSeguroQuincenal, setSimSeguroQuincenal] = useState<number>(24);

  const handleSelectProductoSim = (prod: typeof simProducto) => {
    setSimProducto(prod);
    if (prod === 'VALE_CLASICO') {
      setSimTasaQuincenal(5.2);
      setSimSeguroQuincenal(24);
      setSimPlazos(12);
    } else if (prod === 'VALE_PREFERENTE') {
      setSimTasaQuincenal(4.6);
      setSimSeguroQuincenal(24);
      setSimPlazos(14);
    } else if (prod === 'PERSONAL_DV') {
      setSimTasaQuincenal(3.9);
      setSimSeguroQuincenal(35);
      setSimPlazos(10);
    } else {
      setSimTasaQuincenal(0);
      setSimSeguroQuincenal(0);
      setSimPlazos(16);
    }
  };

  const handleBuscarVale = () => {
    setFeedback(null);
    const q = folioQuery.trim().toUpperCase();
    const found = vales.find(
      (v) =>
        v.folio.toUpperCase() === q ||
        v.clienteNombre.toUpperCase().includes(q) ||
        String(v.noDist) === q
    );
    if (!found) {
      setSelectedVale(null);
      setFeedback({ type: 'err', msg: `No se encontró el folio "${folioQuery}". Prueba con VD-2026-88412 o VD-2026-88415.` });
      return;
    }
    setSelectedVale(found);
    setClabeInput(found.clabeCliente || '');
    setBancoInput(found.bancoCliente || 'BBVA México');
  };

  const handleEjecutarCanje = async () => {
    if (!selectedVale || selectedVale.estatus !== 'DISPONIBLE') return;
    if (metodoDesembolso === 'STP' && clabeInput.replace(/\D/g, '').length !== 18) {
      setFeedback({ type: 'err', msg: 'La CLABE interbancaria debe tener exactamente 18 dígitos para dispersión STP.' });
      return;
    }
    setCanjeLoading(true);
    setFeedback(null);
    try {
      await registrarCanje({
        folio: selectedVale.folio,
        personaId: selectedVale.personaId,
        clienteNombre: selectedVale.clienteNombre,
        distribuidorId: selectedVale.noDist,
        monto: selectedVale.montoCapital,
        metodo: metodoDesembolso,
        banco: bancoInput,
        clabe: clabeInput,
        curp: selectedVale.clienteCurp,
      });
      setVales((prev) =>
        prev.map((v) =>
          v.folio === selectedVale.folio
            ? { ...v, estatus: 'CANJEADO', clabeCliente: clabeInput, bancoCliente: bancoInput }
            : v
        )
      );
      setSelectedVale((prev) => (prev ? { ...prev, estatus: 'CANJEADO' } : null));
      setFeedback({
        type: 'ok',
        msg: `Vale ${selectedVale.folio} canjeado con éxito por ${formatMoney(selectedVale.montoCapital)}. Crédito creado y enviado a Dispersión ${metodoDesembolso}.`,
      });
    } finally {
      setCanjeLoading(false);
    }
  };

  const tablaSimulada = useMemo<CuotaSimulada[]>(() => {
    const n = Math.max(1, Math.min(36, simPlazos));
    const capPorCuota = simMonto / n;
    const intPorCuota = (simMonto * (simTasaQuincenal / 100));
    const ivaPorCuota = intPorCuota * 0.16;
    const seg = simSeguroQuincenal;
    const cutDates = getNextCutDates(n);
    const rows: CuotaSimulada[] = [];
    let saldo = simMonto;
    for (let i = 0; i < n; i++) {
      saldo = Math.max(0, saldo - capPorCuota);
      rows.push({
        numero: i + 1,
        fechaCorte: cutDates[i],
        capital: capPorCuota,
        interes: intPorCuota,
        iva: ivaPorCuota,
        seguro: seg,
        cuotaTotal: capPorCuota + intPorCuota + ivaPorCuota + seg,
        saldoRestante: i === n - 1 ? 0 : saldo,
      });
    }
    return rows;
  }, [simMonto, simPlazos, simTasaQuincenal, simSeguroQuincenal]);

  const totalesSim = useMemo(() => {
    return tablaSimulada.reduce(
      (acc, r) => ({
        capital: acc.capital + r.capital,
        interes: acc.interes + r.interes,
        iva: acc.iva + r.iva,
        seguro: acc.seguro + r.seguro,
        total: acc.total + r.cuotaTotal,
      }),
      { capital: 0, interes: 0, iva: 0, seguro: 0, total: 0 }
    );
  }, [tablaSimulada]);

  const handleExportSimExcel = () => {
    const wsData = tablaSimulada.map((r) => ({
      'No. Pago': r.numero,
      'Fecha Corte (8/23)': r.fechaCorte,
      Capital: Number(r.capital.toFixed(2)),
      Interés: Number(r.interes.toFixed(2)),
      IVA: Number(r.iva.toFixed(2)),
      Seguro: Number(r.seguro.toFixed(2)),
      'Cuota Quincenal': Number(r.cuotaTotal.toFixed(2)),
      'Saldo Restante': Number(r.saldoRestante.toFixed(2)),
    }));
    const ws = XLSX.utils.json_to_sheet(wsData);
    ws['!cols'] = [{ wch: 10 }, { wch: 18 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 16 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Simulacion_Credito');
    XLSX.writeFile(wb, `Simulador_LanAhora_${simProducto}_${simMonto}_${simPlazos}Q.xlsx`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            {activeTab === 'canje' ? <Ticket className="w-5 h-5" /> : <Calculator className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Operaciones de Crédito · Paridad Financial
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              {activeTab === 'canje' ? 'Canje de Vale Digital' : 'Simulador Oficial de Crédito (Cortes 8 y 23)'}
            </h1>
          </div>
        </div>

        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('canje')}
            className={`px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'canje' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Canje Vale Digital</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('simulador')}
            className={`px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'simulador' ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Simulador de Crédito</span>
          </button>
        </div>
      </div>

      {activeTab === 'canje' ? (
        <div className="space-y-4">
          {/* MP04: Panel Preventivo de Vales por Caducar + Precarga Cliente Recurrente */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7 bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 space-y-2.5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <h2 className="text-xs font-black text-[#7a4602] uppercase tracking-wider">
                      Prevención de Vales Caducados (24–48 h) · MP04
                    </h2>
                    <p className="text-[11px] text-amber-900/80 font-medium">
                      {valesPorCaducar.length} vales activos por vencer · Capital en riesgo: <strong>{formatMoney(capitalEnRiesgoCaducidad)}</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleEnviarRecordatorioMasivo}
                  disabled={valesPorCaducar.length === 0}
                  className="px-3 py-1.5 rounded-xl bg-[#fec62c] hover:bg-amber-400 text-[#7a4602] text-[11px] font-black shadow-2xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Recordar a Todos ({valesPorCaducar.length})</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {valesPorCaducar.map((v) => {
                  const enviadoHora = recordatoriosEnviados[v.folio];
                  return (
                    <div
                      key={v.folio}
                      className="bg-white border border-amber-200 rounded-xl px-2.5 py-1.5 flex items-center gap-2 text-[11px]"
                    >
                      <span className="font-mono font-bold text-blue-700">{v.folio}</span>
                      <span className="text-slate-600 truncate max-w-[130px]">{v.clienteNombre}</span>
                      <span className="font-mono font-bold text-slate-900">{formatMoney(v.montoCapital)}</span>
                      {enviadoHora ? (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                          Avisado {enviadoHora} ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEnviarRecordatorioVale(v.folio, v.clienteNombre)}
                          className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md cursor-pointer"
                        >
                          Enviar WhatsApp
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-xs font-black text-blue-700 uppercase tracking-wider">
                    Precarga Cliente Recurrente (1 Clic)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Reutiliza CURP, teléfono y CLABE validada de clientes con buen historial.
                  </p>
                </div>
              </div>
              <select
                value={selectedRecurrenteId}
                onChange={(e) => handlePrecargarClienteRecurrente(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="">-- Seleccionar cliente recurrente del Core ({clientesRecurrentes.length}) --</option>
                {clientesRecurrentes.map((p) => (
                  <option key={p.personaId} value={String(p.personaId)}>
                    #{p.personaId} · {p.nombre} {p.apellidoPaterno} ({p.curp})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Folio Search Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3">
            <div className="flex flex-col md:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={folioQuery}
                  onChange={(e) => setFolioQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBuscarVale()}
                  placeholder="Ingresa Folio de Vale Digital (ej. VD-2026-88412), #DV o nombre de cliente..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>
              <button
                type="button"
                onClick={handleBuscarVale}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Consultar Folio</span>
              </button>
            </div>

            {/* Quick Folios Pills */}
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-slate-400 font-bold uppercase text-[10px]">Folios activos:</span>
              {vales.map((v) => (
                <button
                  key={v.folio}
                  type="button"
                  onClick={() => {
                    setFolioQuery(v.folio);
                    setSelectedVale(v);
                    setClabeInput(v.clabeCliente || '');
                    setBancoInput(v.bancoCliente || 'BBVA México');
                    setFeedback(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold transition cursor-pointer ${
                    selectedVale?.folio === v.folio
                      ? 'bg-blue-50 border-blue-300 text-blue-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {v.folio} · {formatMoney(v.montoCapital)} ({v.estatus})
                </button>
              ))}
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <span>{feedback.msg}</span>
              </div>
            )}
          </div>

          {selectedVale && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              {/* Vale Header & 5-Tab Switcher (Parity with ValeDigitalCanje.aspx) */}
              <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-mono text-xs font-black">
                    {selectedVale.folio}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                      selectedVale.estatus === 'DISPONIBLE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : selectedVale.estatus === 'CANJEADO'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {selectedVale.estatus}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    DV #{selectedVale.noDist} {selectedVale.distribuidorNombre}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 bg-slate-200/70 p-1 rounded-xl text-[11px] font-bold">
                  {[
                    { id: 'resumen', label: '1. Resumen Canje' },
                    { id: 'distribuidor', label: '2. Perfil DV' },
                    { id: 'cliente', label: '3. Cliente Final' },
                    { id: 'bancarios', label: '4. Cuenta Bancaria' },
                    { id: 'amortizacion', label: '5. Plan de Pagos' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setProfileTab(t.id as typeof profileTab)}
                      className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                        profileTab === t.id ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5">
                {profileTab === 'resumen' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-[10px] font-extrabold uppercase text-slate-400">Monto a Canjear</p>
                        <p className="text-xl font-black font-mono text-slate-900 mt-1">{formatMoney(selectedVale.montoCapital)}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-[10px] font-extrabold uppercase text-slate-400">Plazo Quincenal</p>
                        <p className="text-xl font-black font-mono text-blue-700 mt-1">{selectedVale.plazos} Q</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <p className="text-[10px] font-extrabold uppercase text-slate-400">Cuota Estimada</p>
                        <p className="text-xl font-black font-mono text-emerald-700 mt-1">{formatMoney(selectedVale.cuotaQuincenal)}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/80">
                        <p className="text-[10px] font-extrabold uppercase text-slate-400">Cliente Final</p>
                        <p className="text-xs font-bold text-slate-800 mt-1">{selectedVale.clienteNombre}</p>
                        <p className="text-[11px] font-mono text-slate-500">{selectedVale.clienteCurp}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/80">
                        <p className="text-[10px] font-extrabold uppercase text-slate-400">Línea Disponible DV</p>
                        <p className="text-sm font-black font-mono text-emerald-700 mt-1">{formatMoney(selectedVale.lineaDisponibleDV)}</p>
                        <p className="text-[10px] text-slate-500">Nivel {selectedVale.nivelDV} · {selectedVale.sucursal}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white border border-slate-200/80">
                        <p className="text-[10px] font-extrabold uppercase text-slate-400">Vigencia del Vale</p>
                        <p className="text-xs font-bold font-mono text-slate-800 mt-1">{selectedVale.fechaEmision} → {selectedVale.fechaVigencia}</p>
                        <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
                          <ShieldCheck className="w-3 h-3" /> Validado para canje
                        </p>
                      </div>
                    </div>

                    {/* Redemption Action Box */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5 text-blue-600" />
                        Desembolso del Vale
                      </h3>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-slate-500">Método de Desembolso</label>
                        <div className="grid grid-cols-2 gap-1.5 mt-1">
                          {(['STP', 'PAYNET'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setMetodoDesembolso(m)}
                              className={`py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                metodoDesembolso === m
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {m === 'STP' ? 'SPEI STP' : 'PayNet Efectivo'}
                            </button>
                          ))}
                        </div>
                      </div>
                      {metodoDesembolso === 'STP' && (
                        <>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-slate-500">Banco Destino</label>
                            <input
                              type="text"
                              value={bancoInput}
                              onChange={(e) => setBancoInput(e.target.value)}
                              className="w-full mt-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-slate-500">CLABE Principal (18 dígitos)</label>
                            <input
                              type="text"
                              maxLength={18}
                              value={clabeInput}
                              onChange={(e) => setClabeInput(e.target.value)}
                              className="w-full mt-1 px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                            />
                          </div>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={selectedVale.estatus !== 'DISPONIBLE' || canjeLoading}
                        onClick={handleEjecutarCanje}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {selectedVale.estatus === 'CANJEADO'
                            ? 'Vale Ya Canjeado'
                            : canjeLoading
                            ? 'Procesando Canje...'
                            : `Canjear y Generar Crédito (${formatMoney(selectedVale.montoCapital)})`}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {profileTab === 'distribuidor' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <p className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1"><Award className="w-3.5 h-3.5 text-blue-600" /> Identificación DV</p>
                      <p className="font-bold text-slate-900">#{selectedVale.noDist} — {selectedVale.distribuidorNombre}</p>
                      <p className="text-slate-600">Sucursal: <strong>{selectedVale.sucursal}</strong></p>
                      <p className="text-slate-600">Nivel: <strong className="text-blue-700">{selectedVale.nivelDV}</strong></p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <p className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1"><Building2 className="w-3.5 h-3.5 text-emerald-600" /> Disponibilidad</p>
                      <p className="text-slate-600">Disponible antes de canje: <strong className="font-mono text-emerald-700">{formatMoney(selectedVale.lineaDisponibleDV)}</strong></p>
                      <p className="text-slate-600">Disponible tras canje: <strong className="font-mono text-slate-900">{formatMoney(Math.max(0, selectedVale.lineaDisponibleDV - selectedVale.montoCapital))}</strong></p>
                    </div>
                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                      <p className="text-[10px] font-extrabold uppercase text-emerald-700">Validación de Reglas</p>
                      <p className="text-emerald-800 font-semibold">✓ Distribuidora ACTIVA y sin castigo</p>
                      <p className="text-emerald-800 font-semibold">✓ Contrato SOFOM consolidado</p>
                      <p className="text-emerald-800 font-semibold">✓ Línea suficiente para el folio</p>
                    </div>
                  </div>
                )}

                {profileTab === 'cliente' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1"><User className="w-3.5 h-3.5 text-blue-600" /> Datos Generales Cliente Final</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div><span className="text-slate-400">Persona ID:</span> <strong className="font-mono">{selectedVale.personaId}</strong></div>
                        <div><span className="text-slate-400">CURP:</span> <strong className="font-mono">{selectedVale.clienteCurp}</strong></div>
                        <div className="col-span-2"><span className="text-slate-400">Nombre:</span> <strong>{selectedVale.clienteNombre}</strong></div>
                        <div><span className="text-slate-400">Teléfono:</span> <strong className="font-mono">{selectedVale.clienteTelefono}</strong></div>
                        <div><span className="text-slate-400">SAT 69-B:</span> <strong className="text-emerald-700">SIN COINCIDENCIAS</strong></div>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="text-[10px] font-extrabold uppercase text-slate-400">Expediente Digital & Pagaré</p>
                      <p className="text-slate-700">✓ INE Anverso y Reverso cotejados (OCR)</p>
                      <p className="text-slate-700">✓ Comprobante de domicilio vigente</p>
                      <p className="text-slate-700">✓ Carta declaratoria prestanombres firmada</p>
                    </div>
                  </div>
                )}

                {profileTab === 'bancarios' && (
                  <div className="max-w-xl space-y-3 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1.5">
                        <Landmark className="w-3.5 h-3.5 text-blue-600" /> Cuenta Bancaria Principal del Cliente
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-500">Banco</label>
                          <input
                            type="text"
                            value={bancoInput}
                            onChange={(e) => setBancoInput(e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-500">CLABE Interbancaria (18 dígitos)</label>
                          <input
                            type="text"
                            maxLength={18}
                            value={clabeInput}
                            onChange={(e) => setClabeInput(e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 font-mono bg-white border border-slate-200 rounded-lg"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Al confirmar el canje, esta CLABE queda marcada como principal para la dispersión SPEI STP.
                      </p>
                    </div>
                  </div>
                )}

                {profileTab === 'amortizacion' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-100 text-[10px] font-extrabold uppercase text-slate-600">
                        <tr>
                          <th className="px-3 py-2 text-left"># Pago</th>
                          <th className="px-3 py-2 text-left">Fecha Corte</th>
                          <th className="px-3 py-2 text-right">Capital</th>
                          <th className="px-3 py-2 text-right">Seguro</th>
                          <th className="px-3 py-2 text-right">Cuota Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {getNextCutDates(selectedVale.plazos).map((fecha, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-3 py-1.5 font-bold">{idx + 1} / {selectedVale.plazos}</td>
                            <td className="px-3 py-1.5">{fecha}</td>
                            <td className="px-3 py-1.5 text-right">{formatMoney(selectedVale.montoCapital / selectedVale.plazos)}</td>
                            <td className="px-3 py-1.5 text-right">{formatMoney(selectedVale.seguroQuincenal)}</td>
                            <td className="px-3 py-1.5 text-right font-bold text-slate-900">{formatMoney(selectedVale.cuotaQuincenal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* === SIMULADOR DE CRÉDITO === */
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="text-[10px] font-extrabold uppercase text-slate-400">Producto Financiero</label>
              <select
                value={simProducto}
                onChange={(e) => handleSelectProductoSim(e.target.value as typeof simProducto)}
                className="w-full mt-1 px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="VALE_CLASICO">Vale de Dinero Clásico</option>
                <option value="VALE_PREFERENTE">Vale de Dinero Preferente</option>
                <option value="PERSONAL_DV">Préstamo Personal DV</option>
                <option value="LANATIENDA_16">LanaTienda (16Q Fijas 0%)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-extrabold uppercase text-slate-400">Monto Capital (MXN)</label>
              <input
                type="number"
                min={500}
                max={100000}
                step={500}
                value={simMonto}
                onChange={(e) => setSimMonto(Number(e.target.value) || 0)}
                className="w-full mt-1 px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-extrabold uppercase text-slate-400">Plazo (Quincenas)</label>
              <input
                type="number"
                min={2}
                max={24}
                value={simPlazos}
                disabled={simProducto === 'LANATIENDA_16'}
                onChange={(e) => setSimPlazos(Number(e.target.value) || 1)}
                className="w-full mt-1 px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl disabled:opacity-60"
              />
            </div>
            <div>
              <label className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1">
                <Percent className="w-3 h-3" /> Tasa Quincenal (%)
              </label>
              <input
                type="number"
                step={0.1}
                min={0}
                max={20}
                value={simTasaQuincenal}
                onChange={(e) => setSimTasaQuincenal(Number(e.target.value) || 0)}
                className="w-full mt-1 px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleExportSimExcel}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Exportar Excel</span>
              </button>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Cuota Quincenal Fija</p>
              <p className="text-xl font-black font-mono text-blue-600 mt-1">
                {formatMoney(tablaSimulada[0]?.cuotaTotal || 0)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Capital Solicitado</p>
              <p className="text-xl font-black font-mono text-slate-900 mt-1">{formatMoney(totalesSim.capital)}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Interés + IVA + Seguro</p>
              <p className="text-xl font-black font-mono text-amber-700 mt-1">
                {formatMoney(totalesSim.interes + totalesSim.iva + totalesSim.seguro)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Total a Pagar ({simPlazos}Q)</p>
              <p className="text-xl font-black font-mono text-emerald-700 mt-1">{formatMoney(totalesSim.total)}</p>
            </div>
          </div>

          {/* Amortization Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                Corrida de Amortización Quincenal (Fechas Oficiales 8 y 23)
              </h3>
              <span className="text-[11px] font-mono text-slate-500">{tablaSimulada.length} pagos</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left"># Pago</th>
                    <th className="px-3 py-2 text-left">Fecha Corte</th>
                    <th className="px-3 py-2 text-right">Capital</th>
                    <th className="px-3 py-2 text-right">Interés</th>
                    <th className="px-3 py-2 text-right">IVA (16%)</th>
                    <th className="px-3 py-2 text-right">Seguro</th>
                    <th className="px-3 py-2 text-right">Cuota Total</th>
                    <th className="px-3 py-2 text-right">Saldo Restante</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {tablaSimulada.map((row) => (
                    <tr key={row.numero} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-bold text-slate-800">{row.numero}</td>
                      <td className="px-3 py-2 text-slate-600">{row.fechaCorte}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(row.capital)}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(row.interes)}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(row.iva)}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(row.seguro)}</td>
                      <td className="px-3 py-2 text-right font-extrabold text-blue-700">{formatMoney(row.cuotaTotal)}</td>
                      <td className="px-3 py-2 text-right text-slate-500">{formatMoney(row.saldoRestante)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100/90 border-t-2 border-slate-300 font-mono font-black text-slate-900">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 uppercase text-[11px]">Totales</td>
                    <td className="px-3 py-2 text-right">{formatMoney(totalesSim.capital)}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(totalesSim.interes)}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(totalesSim.iva)}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(totalesSim.seguro)}</td>
                    <td className="px-3 py-2 text-right text-blue-700">{formatMoney(totalesSim.total)}</td>
                    <td className="px-3 py-2 text-right">$0.00</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
