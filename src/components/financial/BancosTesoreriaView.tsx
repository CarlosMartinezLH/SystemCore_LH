'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Landmark,
  Banknote,
  ArrowLeftRight,
  Coins,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  Download,
  Plus,
  Search,
  RefreshCw,
  X,
  FileText,
  Printer,
  Play,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  INITIAL_CUENTAS_BANCARIAS,
  INITIAL_MOVIMIENTOS_BANCO,
  INITIAL_CORTES_CAJA,
  INITIAL_PAGOS_CONCILIACION,
  INITIAL_LOTES_DISPERSION,
} from '@/lib/data/financialData';
import {
  CuentaBancariaSistema,
  MovimientoBancario,
  CorteCajaRegistro,
  PagoConciliacionItem,
  CanalConciliacion,
  LoteDispersionBanco,
} from '@/types/financial';
import { useCoreSync } from '@/context/CoreSyncContext';
import { formatMoney } from '@/lib/utils/formatters';
import {
  buildReferenciaClienteFinal,
  clampBonificacionPct,
  MAX_BONIFICACION_PCT,
  PRESUPUESTO_MENSUAL_BONIFICACIONES_MXN,
} from '@/lib/utils/referenciaCF';

interface Props {
  initialTab?: 'caja' | 'movimientos' | 'corte' | 'conciliacion' | 'cf_bonificaciones';
}

const DENOMINACIONES_MXN = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
const CANALES: CanalConciliacion[] = ['PAYNET', 'PAYCASH', 'BANORTE', 'BBVA_COM', 'BBVA_NC', 'OXXO', 'RPMMX', 'STP'];

function downloadTxt(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BancosTesoreriaView({ initialTab = 'caja' }: Props) {
  const { distribuidores, personas, registrarPago } = useCoreSync();
  const [activeTab, setActiveTab] = useState<'caja' | 'movimientos' | 'corte' | 'conciliacion' | 'cf_bonificaciones'>(initialTab);
  const [cuentas, setCuentas] = useState<CuentaBancariaSistema[]>(INITIAL_CUENTAS_BANCARIAS);
  const [movimientos, setMovimientos] = useState<MovimientoBancario[]>(INITIAL_MOVIMIENTOS_BANCO);
  const [cortes, setCortes] = useState<CorteCajaRegistro[]>(INITIAL_CORTES_CAJA);
  const [pagosConc, setPagosConc] = useState<PagoConciliacionItem[]>(INITIAL_PAGOS_CONCILIACION);

  // MP06/MP07: Presupuesto mensual de bonificaciones ($1,000,000/mes) por zona y pagos parciales directos de CF
  const [bonificacionesPorZona, setBonificacionesPorZona] = useState([
    { zona: 'SALTILLO', presupuesto: 280000, ejercido: 214500 },
    { zona: 'TORREÓN', presupuesto: 260000, ejercido: 229800 },
    { zona: 'GÓMEZ PALACIO', presupuesto: 210000, ejercido: 162400 },
    { zona: 'MONCLOVA', presupuesto: 140000, ejercido: 108900 },
    { zona: 'RAMOS ARIZPE', presupuesto: 110000, ejercido: 76200 },
  ]);
  const [cfSelectedId, setCfSelectedId] = useState<string>('');
  const [cfMontoParcial, setCfMontoParcial] = useState<string>('450');
  const [cfBonifInput, setCfBonifInput] = useState<string>('14');
  const [cfZona, setCfZona] = useState<string>('SALTILLO');
  const [pagosParcialesCf, setPagosParcialesCf] = useState<
    Array<{
      id: string;
      referenciaCf: string;
      clienteNombre: string;
      montoAbono: number;
      bonificacionAplicada: number;
      pctAplicado: number;
      zona: string;
      hora: string;
    }>
  >([
    {
      id: 'pcf-1',
      referenciaCf: buildReferenciaClienteFinal(13419),
      clienteNombre: 'JOSÉ EFRAÍN VÁZQUEZ SOSA',
      montoAbono: 325.0,
      bonificacionAplicada: 52.0,
      pctAplicado: 16,
      zona: 'SALTILLO',
      hora: 'Hoy 09:15',
    },
    {
      id: 'pcf-2',
      referenciaCf: buildReferenciaClienteFinal(13421),
      clienteNombre: 'MARÍA ELENA GARZA RIVAS',
      montoAbono: 500.0,
      bonificacionAplicada: 60.0,
      pctAplicado: 12,
      zona: 'TORREÓN',
      hora: 'Hoy 10:04',
    },
  ]);

  const totalEjercidoBonif = useMemo(
    () => bonificacionesPorZona.reduce((acc, z) => acc + z.ejercido, 0),
    [bonificacionesPorZona]
  );
  const pctPresupuestoBonif = Math.min(
    100,
    Math.round((totalEjercidoBonif / PRESUPUESTO_MENSUAL_BONIFICACIONES_MXN) * 1000) / 10
  );

  const clientesFinalesConRef = useMemo(() => {
    const base = (personas || []).slice(0, 15).map((p) => ({
      id: String(p.personaId),
      nombre: `${p.nombre} ${p.apellidoPaterno} ${p.apellidoMaterno || ''}`.trim(),
      curp: p.curp,
      referenciaCf: buildReferenciaClienteFinal(p.personaId),
    }));
    if (base.length > 0) return base;
    return [
      { id: '13419', nombre: 'JOSÉ EFRAÍN VÁZQUEZ SOSA', curp: 'VASJ890211HCL', referenciaCf: buildReferenciaClienteFinal(13419) },
      { id: '13420', nombre: 'ROSA LINDA MORA FLORES', curp: 'MOFR910815MCL', referenciaCf: buildReferenciaClienteFinal(13420) },
      { id: '13421', nombre: 'MARÍA ELENA GARZA RIVAS', curp: 'GARM840520MCL', referenciaCf: buildReferenciaClienteFinal(13421) },
    ];
  }, [personas]);

  const handleRegistrarPagoParcialCf = (e: React.FormEvent) => {
    e.preventDefault();
    const cf = clientesFinalesConRef.find((x) => x.id === cfSelectedId) || clientesFinalesConRef[0];
    if (!cf) return;
    const monto = Number(cfMontoParcial) || 0;
    if (monto <= 0) return;
    const rawPct = Number(cfBonifInput) || 0;
    const pctSeguro = clampBonificacionPct(rawPct);
    const bonif = Number(((monto * pctSeguro) / 100).toFixed(2));

    if (totalEjercidoBonif + bonif > PRESUPUESTO_MENSUAL_BONIFICACIONES_MXN) {
      notify('Alerta MP07: Este abono excede el techo mensual global de $1,000,000 MXN en bonificaciones.');
      return;
    }

    setPagosParcialesCf((prev) => [
      {
        id: `pcf-${Date.now()}`,
        referenciaCf: cf.referenciaCf,
        clienteNombre: cf.nombre,
        montoAbono: monto,
        bonificacionAplicada: bonif,
        pctAplicado: pctSeguro,
        zona: cfZona,
        hora: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
    setBonificacionesPorZona((prev) =>
      prev.map((z) => (z.zona === cfZona ? { ...z, ejercido: Number((z.ejercido + bonif).toFixed(2)) } : z))
    );
    notify(
      rawPct > MAX_BONIFICACION_PCT
        ? `Tope duro 18% aplicado automáticamente. Pago parcial directo CF ${cf.referenciaCf} registrado (${formatMoney(monto)}).`
        : `Pago parcial directo CF ${cf.referenciaCf} aplicado (${formatMoney(monto)} + ${formatMoney(bonif)} bonif. al ${pctSeguro}%).`
    );
  };

  useEffect(() => {
    fetch('/api/financial/data?module=bancos', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success) {
          if (Array.isArray(json.cuentas) && json.cuentas.length > 0) setCuentas(json.cuentas);
          if (Array.isArray(json.movimientos) && json.movimientos.length > 0) setMovimientos(json.movimientos);
          if (Array.isArray(json.cortes) && json.cortes.length > 0) setCortes(json.cortes);
          if (Array.isArray(json.conciliacion) && json.conciliacion.length > 0) setPagosConc(json.conciliacion);
        }
      })
      .catch(() => {});
  }, []);
  const [lotes, setLotes] = useState<LoteDispersionBanco[]>(INITIAL_LOTES_DISPERSION);
  const [toast, setToast] = useState<string | null>(null);

  // === CAJA DV STATE ===
  const [dvQuery, setDvQuery] = useState('1002');
  const [cajaMonto, setCajaMonto] = useState('9795');
  const [cajaBonifPct, setCajaBonifPct] = useState(18);
  const [cajaCuentaId, setCajaCuentaId] = useState('cta-cj-slt');
  const [cajaMedio, setCajaMedio] = useState<'BANORTE_SUCURSAL' | 'STP_SPEI' | 'PAYNET_TIENDAS'>('BANORTE_SUCURSAL');
  const [ultimoRecibo, setUltimoRecibo] = useState<{ folio: string; dv: string; monto: number; bonif: number; fecha: string } | null>(null);

  // === MOVIMIENTOS / GASTOS STATE ===
  const [movSubTab, setMovSubTab] = useState<'movimientos' | 'gastos'>('movimientos');
  const [cuentaFilter, setCuentaFilter] = useState('TODAS');
  const [movModalOpen, setMovModalOpen] = useState(false);
  const [newMov, setNewMov] = useState({
    cuentaId: 'cta-stp-1',
    cuentaDestinoId: 'cta-ban-1',
    tipo: 'EGRESO' as MovimientoBancario['tipo'],
    rubro: 'GASTOS_OPERATIVOS',
    sucursal: 'SALTILLO',
    concepto: '',
    referencia: '',
    monto: '',
  });

  // === CORTE DE CAJA STATE ===
  const [corteSucursal, setCorteSucursal] = useState('SALTILLO');
  const [denomCounts, setDenomCounts] = useState<Record<number, number>>({
    1000: 40,
    500: 65,
    200: 45,
    100: 22,
    50: 11,
    20: 0,
    10: 0,
    5: 0,
    2: 0,
    1: 0,
  });

  // === CONCILIACIÓN STATE ===
  const [canalFilter, setCanalFilter] = useState<string>('TODOS');
  const [concSubTab, setConcSubTab] = useState<'pagos' | 'lotes'>('pagos');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const selectedDv = useMemo(() => {
    const q = dvQuery.trim().toLowerCase();
    if (!q) return distribuidores[0] || null;
    return (
      distribuidores.find(
        (d) => String(d.noDist) === q || d.nombreDistribuidor.toLowerCase().includes(q)
      ) || distribuidores[0] || null
    );
  }, [distribuidores, dvQuery]);

  const handleRegistrarPagoCaja = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDv) return;
    const montoNum = Number(cajaMonto) || 0;
    if (montoNum <= 0) return;
    const pctSeguro = clampBonificacionPct(cajaBonifPct);
    const bonifMonto = Number(((montoNum * pctSeguro) / (100 - pctSeguro)).toFixed(2));
    const totalAbono = montoNum + bonifMonto;

    await registrarPago({
      noDist: selectedDv.noDist,
      monto: totalAbono,
      medioPago: cajaMedio,
      referencia: `CAJA-${Date.now().toString().slice(-6)}`,
    });

    const folio = `REC-${Date.now().toString().slice(-6)}`;
    const cuenta = cuentas.find((c) => c.id === cajaCuentaId);
    const nuevoSaldo = (cuenta?.saldoActual || 0) + montoNum;
    setCuentas((prev) => prev.map((c) => (c.id === cajaCuentaId ? { ...c, saldoActual: nuevoSaldo } : c)));
    setMovimientos((prev) => [
      {
        id: `mov-${Date.now()}`,
        folio,
        fecha: new Date().toLocaleString('es-MX'),
        cuentaId: cajaCuentaId,
        cuentaAlias: cuenta?.alias || 'Caja Sucursal',
        tipo: 'INGRESO',
        rubro: 'COBRANZA_DISTRIBUIDOR',
        sucursal: selectedDv.sucursal,
        concepto: `Pago en Caja DV #${selectedDv.noDist} ${selectedDv.nombreDistribuidor} (Bonif. ${cajaBonifPct}%)`,
        referencia: folio,
        monto: montoNum,
        saldoPosterior: nuevoSaldo,
        usuario: 'Cajero Core',
        estatus: 'APLICADO',
      },
      ...prev,
    ]);
    setUltimoRecibo({
      folio,
      dv: `#${selectedDv.noDist} ${selectedDv.nombreDistribuidor}`,
      monto: montoNum,
      bonif: bonifMonto,
      fecha: new Date().toLocaleString('es-MX'),
    });
    notify(`Pago aplicado a DV #${selectedDv.noDist}: ${formatMoney(montoNum)} efectivo + ${formatMoney(bonifMonto)} bonificación.`);
  };

  const handleSaveMovimiento = (e: React.FormEvent) => {
    e.preventDefault();
    const montoNum = Number(newMov.monto) || 0;
    if (montoNum <= 0) return;
    const cta = cuentas.find((c) => c.id === newMov.cuentaId);
    const delta = newMov.tipo === 'INGRESO' ? montoNum : -montoNum;
    const nuevoSaldo = (cta?.saldoActual || 0) + delta;

    setCuentas((prev) =>
      prev.map((c) => {
        if (c.id === newMov.cuentaId) return { ...c, saldoActual: nuevoSaldo };
        if (newMov.tipo === 'TRASPASO' && c.id === newMov.cuentaDestinoId) {
          return { ...c, saldoActual: c.saldoActual + montoNum };
        }
        return c;
      })
    );

    const folio = `MV-2026-${Math.floor(8810 + Math.random() * 900)}`;
    setMovimientos((prev) => [
      {
        id: `mov-${Date.now()}`,
        folio,
        fecha: new Date().toLocaleString('es-MX'),
        cuentaId: newMov.cuentaId,
        cuentaAlias: cta?.alias || '',
        tipo: newMov.tipo,
        rubro: newMov.rubro,
        sucursal: newMov.sucursal,
        concepto: newMov.concepto || `${newMov.tipo} registrado manualmente`,
        referencia: newMov.referencia || folio,
        monto: montoNum,
        saldoPosterior: nuevoSaldo,
        usuario: 'Tesorería Core',
        estatus: 'APLICADO',
      },
      ...prev,
    ]);
    setMovModalOpen(false);
    setNewMov({ ...newMov, concepto: '', referencia: '', monto: '' });
    notify(`Movimiento ${folio} registrado (${formatMoney(montoNum)}).`);
  };

  const totalCorteContado = useMemo(
    () => DENOMINACIONES_MXN.reduce((sum, d) => sum + d * (denomCounts[d] || 0), 0),
    [denomCounts]
  );

  const esperadoCaja = useMemo(() => {
    const caja = cuentas.find((c) => c.tipo === 'CAJA_SUCURSAL' && c.sucursal === corteSucursal);
    return caja?.saldoActual || 84250;
  }, [cuentas, corteSucursal]);

  const handleCerrarCorte = () => {
    const folio = `CORTE-${corteSucursal.slice(0, 3)}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
    const nuevo: CorteCajaRegistro = {
      id: `cc-${Date.now()}`,
      folio,
      fecha: new Date().toLocaleString('es-MX'),
      sucursal: corteSucursal,
      cuentaCaja: `Caja Operativa ${corteSucursal}`,
      cajero: 'Administrador Core',
      totalEfectivoContado: totalCorteContado,
      totalSistemaEsperado: esperadoCaja,
      diferencia: totalCorteContado - esperadoCaja,
      denominaciones: DENOMINACIONES_MXN.filter((d) => (denomCounts[d] || 0) > 0).map((d) => ({ valor: d, cantidad: denomCounts[d] || 0 })),
      estatus: 'CERRADO',
      polizaGenerada: true,
    };
    setCortes((prev) => [nuevo, ...prev]);
    notify(`Corte de caja ${folio} cerrado con diferencia de ${formatMoney(nuevo.diferencia)}. Pólizas listas para Contpaq.`);
  };

  const handleAplicarPagosPendientes = () => {
    let count = 0;
    setPagosConc((prev) =>
      prev.map((p) => {
        if (p.estatus === 'PENDIENTE') {
          count += 1;
          return { ...p, estatus: 'APLICADO' };
        }
        return p;
      })
    );
    notify(count > 0 ? `Worker AplicaPagos ejecutado: ${count} pagos bancarios aplicados a cartera.` : 'No había pagos pendientes por aplicar.');
  };

  const handleUploadConciliacionFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const canalDetectado: CanalConciliacion =
      canalFilter !== 'TODOS' ? (canalFilter as CanalConciliacion) : 'BANORTE';
    const nuevo: PagoConciliacionItem = {
      id: `pc-${Date.now()}`,
      canal: canalDetectado,
      referencia: `IMP-${Date.now().toString().slice(-8)}`,
      fechaPago: new Date().toLocaleString('es-MX'),
      fechaCarga: new Date().toLocaleString('es-MX'),
      noDist: 1002,
      distribuidorNombre: 'BERTHA ALICIA TELLO LARA',
      sucursal: 'SALTILLO',
      monto: 7450,
      comisionCanal: canalDetectado === 'OXXO' ? 15 : canalDetectado === 'PAYNET' ? 11 : 0,
      estatus: 'PENDIENTE',
      archivoOrigen: file.name,
    };
    setPagosConc((prev) => [nuevo, ...prev]);
    notify(`Archivo "${file.name}" cargado en canal ${canalDetectado}. Listo para aplicar.`);
    e.target.value = '';
  };

  const gastosAgrupados = useMemo(() => {
    const map: Record<string, { rubro: string; count: number; total: number }> = {};
    movimientos
      .filter((m) => m.tipo === 'EGRESO' && m.estatus === 'APLICADO')
      .forEach((m) => {
        if (!map[m.rubro]) map[m.rubro] = { rubro: m.rubro, count: 0, total: 0 };
        map[m.rubro].count += 1;
        map[m.rubro].total += m.monto;
      });
    return Object.values(map);
  }, [movimientos]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Tesorería, Bancos y Caja · Paridad Financial
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              {activeTab === 'caja'
                ? 'Caja Operativa: Pagos de Distribuidor'
                : activeTab === 'movimientos'
                ? 'Movimientos de Cuenta, Traspasos y Gastos por Rubro'
                : activeTab === 'corte'
                ? 'Corte de Caja por Denominaciones y Pólizas'
                : activeTab === 'cf_bonificaciones'
                ? 'Pagos Parciales por Cliente Final y Presupuesto de Bonificaciones ($1M/mes)'
                : 'Conciliación Multibanco (8 Canales) y Lotes de Dispersión'}
            </h1>
          </div>
        </div>

        <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          {[
            { id: 'caja', label: 'Caja Pagos DV', icon: Banknote },
            { id: 'cf_bonificaciones', label: 'Pagos CF & Bonif. ($1M)', icon: CheckCircle2 },
            { id: 'movimientos', label: 'Movimientos y Gastos', icon: ArrowLeftRight },
            { id: 'corte', label: 'Corte de Caja', icon: Coins },
            { id: 'conciliacion', label: 'Conciliación y Lotes', icon: Landmark },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === t.id ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Multisaldos Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {cuentas.map((c) => (
          <div key={c.id} className="bg-white rounded-xl border border-slate-200/80 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-blue-600 font-mono">{c.clave}</span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{c.sucursal}</span>
            </div>
            <p className="text-[11px] font-bold text-slate-700 truncate mt-1">{c.alias}</p>
            <p className="text-sm font-black font-mono text-slate-900 mt-1">{formatMoney(c.saldoActual)}</p>
          </div>
        ))}
      </div>

      {/* TAB MP06/MP07: PAGOS PARCIALES CLIENTE FINAL & PRESUPUESTO BONIFICACIONES $1M/MES */}
      {activeTab === 'cf_bonificaciones' && (
        <div className="space-y-4">
          {/* Monitor de Presupuesto Mensual $1,000,000 MXN */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-blue-600">
                  Control en Tiempo Real · MP06 / MP07 (Sin hojas manuales por zona)
                </p>
                <h2 className="text-base font-black text-slate-900">
                  Presupuesto Mensual de Bonificaciones · Techo {formatMoney(PRESUPUESTO_MENSUAL_BONIFICACIONES_MXN)} (Tope Duro {MAX_BONIFICACION_PCT}%)
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-slate-500">Ejercido Mes Actual</div>
                <div className="text-lg font-black font-mono text-slate-900">
                  {formatMoney(totalEjercidoBonif)}{' '}
                  <span
                    className={`text-xs font-black px-2 py-0.5 rounded-full ${
                      pctPresupuestoBonif >= 95
                        ? 'bg-rose-100 text-rose-800'
                        : pctPresupuestoBonif >= 80
                        ? 'bg-amber-100 text-[#7a4602]'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {pctPresupuestoBonif}%
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <div
                className={`h-full transition-all duration-300 ${
                  pctPresupuestoBonif >= 95
                    ? 'bg-rose-500'
                    : pctPresupuestoBonif >= 80
                    ? 'bg-[#fec62c]'
                    : 'bg-[#43af37]'
                }`}
                style={{ width: `${pctPresupuestoBonif}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {bonificacionesPorZona.map((z) => {
                const pctZona = Math.min(100, Math.round((z.ejercido / z.presupuesto) * 100));
                const disponible = Math.max(0, z.presupuesto - z.ejercido);
                return (
                  <div key={z.zona} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-700">{z.zona}</span>
                      <span
                        className={`text-[10px] font-black ${
                          pctZona >= 90 ? 'text-rose-600' : pctZona >= 80 ? 'text-amber-600' : 'text-emerald-700'
                        }`}
                      >
                        {pctZona}%
                      </span>
                    </div>
                    <div className="text-xs font-black font-mono text-slate-900">{formatMoney(z.ejercido)}</div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          pctZona >= 90 ? 'bg-rose-500' : pctZona >= 80 ? 'bg-[#fec62c]' : 'bg-[#43af37]'
                        }`}
                        style={{ width: `${pctZona}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Disponible: <strong className="font-mono text-slate-700">{formatMoney(disponible)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Captura Directa de Pago Parcial por Cliente Final + Historial */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <form
              onSubmit={handleRegistrarPagoParcialCf}
              className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3.5 text-xs"
            >
              <div>
                <h3 className="text-sm font-black text-slate-900">Registrar Pago Parcial Directo (Cliente Final)</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Aplica directo a la Referencia Base-10 única del Cliente Final sin redirecciones manuales.
                </p>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Cliente Final y Referencia Base-10</label>
                <select
                  value={cfSelectedId || clientesFinalesConRef[0]?.id || ''}
                  onChange={(e) => setCfSelectedId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                >
                  {clientesFinalesConRef.map((cf) => (
                    <option key={cf.id} value={cf.id}>
                      Ref {cf.referenciaCf} · {cf.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">Abono Parcial (MXN)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={cfMontoParcial}
                    onChange={(e) => setCfMontoParcial(e.target.value)}
                    className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">
                    % Bonificación (Tope {MAX_BONIFICACION_PCT}%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="25"
                    step="0.5"
                    value={cfBonifInput}
                    onChange={(e) => setCfBonifInput(e.target.value)}
                    className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                  {Number(cfBonifInput) > MAX_BONIFICACION_PCT && (
                    <p className="text-[10px] font-bold text-rose-600 mt-1">
                      Bloqueo automático: se ajustará al tope normativo de {MAX_BONIFICACION_PCT}%.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Zona Presupuestal</label>
                <select
                  value={cfZona}
                  onChange={(e) => setCfZona(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  {bonificacionesPorZona.map((z) => (
                    <option key={z.zona} value={z.zona}>
                      {z.zona}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-2xs transition cursor-pointer"
              >
                Aplicar Abono Parcial Directo a CF
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">
                  Bitácora de Recuperación Directa por Cliente Final ({pagosParcialesCf.length})
                </h3>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Prefijo &quot;2&quot; + Base-10 Luhn
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Ref. CF (Base-10)</th>
                      <th className="py-2.5 px-3">Cliente Final</th>
                      <th className="py-2.5 px-3 text-right">Abono Parcial</th>
                      <th className="py-2.5 px-3 text-right">Bonificación</th>
                      <th className="py-2.5 px-3">Zona</th>
                      <th className="py-2.5 px-3">Hora</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagosParcialesCf.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-black text-blue-700">{p.referenciaCf}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{p.clienteNombre}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-slate-900">{formatMoney(p.montoAbono)}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-emerald-700">
                          {formatMoney(p.bonificacionAplicada)} ({p.pctAplicado}%)
                        </td>
                        <td className="py-2.5 px-3 text-[11px] font-bold text-slate-600">{p.zona}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{p.hora}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: CAJA PAGOS DV */}
      {activeTab === 'caja' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleRegistrarPagoCaja} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4 text-xs">
            <h3 className="text-sm font-extrabold text-slate-900">Captura de Pago de Distribuidora (BancosCaja)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Buscar Distribuidora (#DV o Nombre)</label>
                <div className="relative mt-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={dvQuery}
                    onChange={(e) => setDvQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Cuenta / Caja Receptora</label>
                <select
                  value={cajaCuentaId}
                  onChange={(e) => setCajaCuentaId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  {cuentas.map((c) => (
                    <option key={c.id} value={c.id}>{c.clave} — {c.alias}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Importe Recibido (MXN)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={cajaMonto}
                  onChange={(e) => setCajaMonto(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-black text-sm"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Escala Bonificación Pronto Pago</label>
                <select
                  value={cajaBonifPct}
                  onChange={(e) => setCajaBonifPct(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value={18}>18% — Día 15 / 30 (Diamante Puntual)</option>
                  <option value={16}>16% — Día 01 / 16 (Oro)</option>
                  <option value={14}>14% — Día 02 / 17 (Plata)</option>
                  <option value={12}>12% — Día 03 / 18 (Bronce)</option>
                  <option value={0}>0% — Pago Extemporáneo / Sin Bonificación</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Medio de Pago</label>
                <select
                  value={cajaMedio}
                  onChange={(e) => setCajaMedio(e.target.value as typeof cajaMedio)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="BANORTE_SUCURSAL">Efectivo / Sucursal Banorte</option>
                  <option value="STP_SPEI">Transferencia SPEI STP</option>
                  <option value="PAYNET_TIENDAS">Corresponsal PayNet</option>
                </select>
              </div>
            </div>

            {selectedDv && (
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase text-blue-600">Distribuidora Seleccionada</p>
                  <p className="text-sm font-black text-slate-900">#{selectedDv.noDist} {selectedDv.nombreDistribuidor}</p>
                  <p className="text-[11px] text-slate-600">{selectedDv.sucursal} · Nivel {selectedDv.nivel}</p>
                </div>
                <div className="text-right font-mono">
                  <p className="text-[10px] uppercase text-slate-500">Saldo Actual / Disponible</p>
                  <p className="font-bold text-slate-900">{formatMoney(selectedDv.saldoActual)} / <span className="text-emerald-700">{formatMoney(selectedDv.disponible)}</span></p>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Aplicar Abono a Cartera y Emitir Recibo</span>
            </button>
          </form>

          {/* Ticket / Comprobante Box */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 text-xs space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Printer className="w-4 h-4 text-blue-600" /> Último Comprobante de Pago (repMovBanco)
            </h3>
            {ultimoRecibo ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-2 font-mono">
                <div className="text-center border-b border-slate-200 pb-2">
                  <p className="font-black text-slate-900">LANAHORA SOFOM E.N.R.</p>
                  <p className="text-[10px] text-slate-500">COMPROBANTE DE PAGO DE DISTRIBUIDOR</p>
                </div>
                <div className="flex justify-between"><span>Folio:</span><strong>{ultimoRecibo.folio}</strong></div>
                <div className="flex justify-between"><span>Fecha:</span><span>{ultimoRecibo.fecha}</span></div>
                <div><span className="text-slate-500">DV:</span> <strong>{ultimoRecibo.dv}</strong></div>
                <div className="flex justify-between pt-1 border-t border-slate-200"><span>Efectivo Recibido:</span><strong>{formatMoney(ultimoRecibo.monto)}</strong></div>
                <div className="flex justify-between text-emerald-700"><span>Bonificación Aplicada:</span><strong>{formatMoney(ultimoRecibo.bonif)}</strong></div>
                <div className="flex justify-between font-black text-sm pt-1 border-t border-slate-300"><span>Total Acreditado:</span><span>{formatMoney(ultimoRecibo.monto + ultimoRecibo.bonif)}</span></div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full mt-2 py-1.5 bg-slate-900 text-white rounded-lg font-sans font-bold text-xs cursor-pointer"
                >
                  Imprimir Recibo
                </button>
              </div>
            ) : (
              <p className="text-slate-400 italic">Aplica un pago en caja para generar el recibo oficial y actualizar el saldo de la distribuidora en tiempo real.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MOVIMIENTOS DE CUENTA Y GASTOS POR RUBRO */}
      {activeTab === 'movimientos' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMovSubTab('movimientos')}
                  className={`px-3 py-1.5 rounded-md cursor-pointer ${movSubTab === 'movimientos' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'}`}
                >
                  Estado de Cuenta Bancario
                </button>
                <button
                  type="button"
                  onClick={() => setMovSubTab('gastos')}
                  className={`px-3 py-1.5 rounded-md cursor-pointer ${movSubTab === 'gastos' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'}`}
                >
                  Reporte de Gastos por Rubro
                </button>
              </div>
              <select
                value={cuentaFilter}
                onChange={(e) => setCuentaFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="TODAS">Todas las Cuentas</option>
                {cuentas.map((c) => (
                  <option key={c.id} value={c.id}>{c.clave} — {c.alias}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMovModalOpen(true)}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Nuevo Movimiento / Traspaso
              </button>
              <button
                type="button"
                onClick={() => {
                  const ws = XLSX.utils.json_to_sheet(movSubTab === 'gastos' ? gastosAgrupados : movimientos);
                  const wb = XLSX.utils.book_new();
                  XLSX.utils.book_append_sheet(wb, ws, movSubTab.toUpperCase());
                  XLSX.writeFile(wb, `Bancos_${movSubTab}.xlsx`);
                }}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
            </div>
          </div>

          {movSubTab === 'movimientos' ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Folio / Fecha</th>
                      <th className="px-3 py-2.5 text-left">Cuenta</th>
                      <th className="px-3 py-2.5 text-center">Tipo</th>
                      <th className="px-3 py-2.5 text-left">Rubro / Concepto</th>
                      <th className="px-3 py-2.5 text-right">Monto</th>
                      <th className="px-3 py-2.5 text-right">Saldo Posterior</th>
                      <th className="px-3 py-2.5 text-right">Póliza .txt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movimientos
                      .filter((m) => cuentaFilter === 'TODAS' || m.cuentaId === cuentaFilter)
                      .map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono">
                            <div className="font-bold text-slate-900">{m.folio}</div>
                            <div className="text-[10px] text-slate-500">{m.fecha}</div>
                          </td>
                          <td className="px-3 py-2 font-semibold text-slate-700">{m.cuentaAlias}</td>
                          <td className="px-3 py-2 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                m.tipo === 'INGRESO'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : m.tipo === 'TRASPASO'
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {m.tipo}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-bold text-slate-800">{m.rubro}</div>
                            <div className="text-[11px] text-slate-500">{m.concepto}</div>
                          </td>
                          <td className={`px-3 py-2 text-right font-mono font-extrabold ${m.tipo === 'INGRESO' ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {m.tipo === 'INGRESO' ? '+' : '-'}{formatMoney(m.monto)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-700">{formatMoney(m.saldoPosterior)}</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                downloadTxt(
                                  `POLIZA_${m.folio}.txt`,
                                  `P  ${m.fecha}  ${m.tipo}  ${m.folio}  ${m.concepto}\r\nM  102-01-001  ${m.tipo === 'INGRESO' ? m.monto.toFixed(2) : '0.00'}  ${m.tipo !== 'INGRESO' ? m.monto.toFixed(2) : '0.00'}  ${m.referencia}\r\nM  105-02-001  ${m.tipo !== 'INGRESO' ? m.monto.toFixed(2) : '0.00'}  ${m.tipo === 'INGRESO' ? m.monto.toFixed(2) : '0.00'}  ${m.rubro}\r\n`
                                )
                              }
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" /> Contpaq
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Rubro de Gasto</th>
                    <th className="px-4 py-2.5 text-center">Movimientos</th>
                    <th className="px-4 py-2.5 text-right">Total Erogado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {gastosAgrupados.map((g) => (
                    <tr key={g.rubro} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-bold text-slate-800">{g.rubro}</td>
                      <td className="px-4 py-2.5 text-center font-mono">{g.count}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-extrabold text-rose-700">{formatMoney(g.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CORTE DE CAJA POR DENOMINACIONES */}
      {activeTab === 'corte' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Arqueo y Corte de Caja por Denominación</h3>
              <select
                value={corteSucursal}
                onChange={(e) => setCorteSucursal(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                <option value="SALTILLO">SALTILLO</option>
                <option value="GÓMEZ PALACIO">GÓMEZ PALACIO</option>
                <option value="TORREÓN">TORREÓN</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DENOMINACIONES_MXN.map((d) => (
                <div key={d} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-mono font-extrabold text-slate-700 w-16">${d} MXN</span>
                  <input
                    type="number"
                    min={0}
                    value={denomCounts[d] || 0}
                    onChange={(e) => setDenomCounts({ ...denomCounts, [d]: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-16 px-2 py-1 text-center font-mono bg-white border border-slate-200 rounded-lg"
                  />
                  <span className="font-mono font-bold text-slate-900 w-24 text-right">
                    {formatMoney(d * (denomCounts[d] || 0))}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 text-white grid grid-cols-3 gap-2 font-mono">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-sans">Contado Físico</p>
                <p className="text-sm font-black">{formatMoney(totalCorteContado)}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-sans">Esperado Sistema</p>
                <p className="text-sm font-black">{formatMoney(esperadoCaja)}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-sans">Diferencia</p>
                <p className={`text-sm font-black ${totalCorteContado - esperadoCaja === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {formatMoney(totalCorteContado - esperadoCaja)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCerrarCorte}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-extrabold cursor-pointer"
            >
              Cerrar Corte de Caja y Generar Pólizas Contables
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-slate-900">Listado de Cortes de Cuentas (repBancosCortesLista)</h3>
            <div className="space-y-2.5">
              {cortes.map((c) => (
                <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono font-black text-slate-900">{c.folio}</span>
                      <span className="ml-2 text-[10px] text-slate-500">{c.fecha} · {c.cajero}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                      {c.estatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span>Contado: <strong>{formatMoney(c.totalEfectivoContado)}</strong></span>
                    <span>Dif: <strong className={c.diferencia === 0 ? 'text-emerald-700' : 'text-rose-600'}>{formatMoney(c.diferencia)}</strong></span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(['INGRESOS', 'EGRESOS', 'DIARIO'] as const).map((tipoPol) => (
                      <button
                        key={tipoPol}
                        type="button"
                        onClick={() =>
                          downloadTxt(
                            `POLIZA_${tipoPol}_${c.folio}.txt`,
                            `POLIZA ${tipoPol} CORTE ${c.folio} (${c.sucursal})\r\nFECHA: ${c.fecha}\r\nMONTO: ${c.totalEfectivoContado.toFixed(2)}\r\n`
                          )
                        }
                        className="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FileText className="w-3 h-3" /> Póliza {tipoPol}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONCILIACIÓN MULTIBANCO & LOTES */}
      {activeTab === 'conciliacion' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setConcSubTab('pagos')}
                  className={`px-3 py-1.5 rounded-md cursor-pointer ${concSubTab === 'pagos' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'}`}
                >
                  Pagos & Conciliación (8 Canales)
                </button>
                <button
                  type="button"
                  onClick={() => setConcSubTab('lotes')}
                  className={`px-3 py-1.5 rounded-md cursor-pointer ${concSubTab === 'lotes' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'}`}
                >
                  Lotes de Dispersión Bancaria
                </button>
              </div>

              {concSubTab === 'pagos' && (
                <select
                  value={canalFilter}
                  onChange={(e) => setCanalFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="TODOS">Todos los Canales</option>
                  {CANALES.map((cn) => (
                    <option key={cn} value={cn}>{cn}</option>
                  ))}
                </select>
              )}
            </div>

            {concSubTab === 'pagos' && (
              <div className="flex flex-wrap gap-2">
                <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-blue-600" />
                  <span>Cargar Archivo Banco (.txt/.csv)</span>
                  <input type="file" accept=".txt,.csv,.dat" onChange={handleUploadConciliacionFile} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={handleAplicarPagosPendientes}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Ejecutar AplicaPagos
                </button>
              </div>
            )}
          </div>

          {concSubTab === 'pagos' ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Canal</th>
                      <th className="px-3 py-2.5 text-left">Referencia / Archivo</th>
                      <th className="px-3 py-2.5 text-left">Distribuidora</th>
                      <th className="px-3 py-2.5 text-left">Fecha Pago</th>
                      <th className="px-3 py-2.5 text-right">Monto</th>
                      <th className="px-3 py-2.5 text-right">Comisión</th>
                      <th className="px-3 py-2.5 text-center">Estatus</th>
                      <th className="px-3 py-2.5 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagosConc
                      .filter((p) => canalFilter === 'TODOS' || p.canal === canalFilter)
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px] font-extrabold">
                              {p.canal}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-mono">
                            <div className="font-bold text-slate-900">{p.referencia}</div>
                            <div className="text-[10px] text-slate-500">{p.archivoOrigen}</div>
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-mono font-bold text-blue-700">#{p.noDist}</span> {p.distribuidorNombre}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600">{p.fechaPago}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">{formatMoney(p.monto)}</td>
                          <td className="px-3 py-2 text-right font-mono text-slate-500">{formatMoney(p.comisionCanal)}</td>
                          <td className="px-3 py-2 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                p.estatus === 'APLICADO'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : p.estatus === 'ERROR_REFERENCIA'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {p.estatus}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            {p.estatus !== 'APLICADO' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPagosConc((prev) => prev.map((x) => (x.id === p.id ? { ...x, estatus: 'APLICADO' } : x)));
                                  notify(`Pago ${p.referencia} reaplicado manualmente a DV #${p.noDist}.`);
                                }}
                                className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" /> Reaplicar
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Folio Lote</th>
                    <th className="px-3 py-2.5 text-left">Banco / Cuenta</th>
                    <th className="px-3 py-2.5 text-center">Registros</th>
                    <th className="px-3 py-2.5 text-right">Monto Total</th>
                    <th className="px-3 py-2.5 text-center">Estatus</th>
                    <th className="px-3 py-2.5 text-right">Layout .txt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lotes.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono font-bold text-slate-900">
                        <div>{l.folioLote}</div>
                        <div className="text-[10px] text-slate-500">{l.fechaCreacion} · {l.usuario}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-800">{l.banco}</div>
                        <div className="text-[10px] text-slate-500">{l.cuentaOrigen}</div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold">{l.totalRegistros}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-extrabold text-blue-700">{formatMoney(l.montoTotal)}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          {l.estatus}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-1">
                        <button
                          type="button"
                          onClick={() =>
                            downloadTxt(
                              l.archivoLayout,
                              `H|${l.folioLote}|${l.banco}|${l.totalRegistros}|${l.montoTotal.toFixed(2)}\r\nD|001|012078015488920111|6000.00|VALE_LANAHORA\r\n`
                            )
                          }
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> Layout
                        </button>
                        {l.estatus !== 'CONFIRMADO' && (
                          <button
                            type="button"
                            onClick={() => {
                              setLotes((prev) => prev.map((x) => (x.id === l.id ? { ...x, estatus: 'CONFIRMADO' } : x)));
                              notify(`Lote ${l.folioLote} confirmado como dispersado.`);
                            }}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Nuevo Movimiento Bancario */}
      {movModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form onSubmit={handleSaveMovimiento} className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Registrar Movimiento Bancario / Traspaso</h3>
              <button type="button" onClick={() => setMovModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-200 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Tipo</label>
                <select value={newMov.tipo} onChange={(e) => setNewMov({ ...newMov, tipo: e.target.value as MovimientoBancario['tipo'] })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                  <option value="INGRESO">INGRESO</option>
                  <option value="EGRESO">EGRESO / GASTO</option>
                  <option value="TRASPASO">TRASPASO ENTRE CUENTAS</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Cuenta Origen</label>
                <select value={newMov.cuentaId} onChange={(e) => setNewMov({ ...newMov, cuentaId: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                  {cuentas.map((c) => <option key={c.id} value={c.id}>{c.clave} — {c.alias}</option>)}
                </select>
              </div>
              {newMov.tipo === 'TRASPASO' && (
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Cuenta Destino</label>
                  <select value={newMov.cuentaDestinoId} onChange={(e) => setNewMov({ ...newMov, cuentaDestinoId: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                    {cuentas.filter((c) => c.id !== newMov.cuentaId).map((c) => <option key={c.id} value={c.id}>{c.clave} — {c.alias}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Rubro</label>
                <select value={newMov.rubro} onChange={(e) => setNewMov({ ...newMov, rubro: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                  <option value="GASTOS_OPERATIVOS">GASTOS OPERATIVOS</option>
                  <option value="VIATICOS_GESTORIA">VIÁTICOS GESTORÍA</option>
                  <option value="NOMINA_BONOS">NÓMINA Y BONOS</option>
                  <option value="FONDEO_DISPERSION">FONDEO DISPERSIÓN</option>
                  <option value="COBRANZA_DISTRIBUIDOR">COBRANZA DISTRIBUIDOR</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Monto (MXN)</label>
                <input required type="number" step="0.01" value={newMov.monto} onChange={(e) => setNewMov({ ...newMov, monto: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-slate-500">Concepto</label>
                <input required type="text" value={newMov.concepto} onChange={(e) => setNewMov({ ...newMov, concepto: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setMovModalOpen(false)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold cursor-pointer">Cancelar</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">Guardar Movimiento</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
