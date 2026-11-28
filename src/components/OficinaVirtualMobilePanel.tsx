'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  Wallet,
  MapPin,
  TrendingUp,
  Calendar,
  CheckCircle2,
  QrCode,
  Search,
  RefreshCw,
  FileText,
  Phone,
} from 'lucide-react';
import { formatMoney } from '@/lib/utils/formatters';

interface OficinaKpis {
  distribuidorasActivas: number;
  distribuidorasEnMora: number;
  saldoTotalCartera: number;
  saldoVencido: number;
  saldoEnRiesgo: number;
  porcentajeRecuperacion: number;
}

interface OficinaDvItem {
  noDist: number;
  nombreDistribuidor: string;
  sucursal: string;
  coordinador: string;
  telefono: string;
  saldoActual: number;
  saldoAtrasado: number;
  diasAtraso: number;
}

export default function OficinaVirtualMobilePanel() {
  const [tab, setTab] = useState<'inicio' | 'cartera' | 'visita' | 'colocacion' | 'cortes'>('inicio');
  const [kpis, setKpis] = useState<OficinaKpis | null>(null);
  const [topDvs, setTopDvs] = useState<{ noDist: number; nombre: string; saldoActual: number }[]>([]);
  const [cartera, setCartera] = useState<OficinaDvItem[]>([]);
  const [colocacion, setColocacion] = useState<Array<{ noDist: number; nombreDistribuidor: string; sucursal: string; colocado: number; canjesColocados: number }>>([]);
  const [cortes, setCortes] = useState<Array<{ noDist: number; nombreDistribuidor: string; porCobrar: number; recuperado: number; recuperacionPorcentaje: number }>>([]);
  const [tiposGestion, setTiposGestion] = useState<Array<{ id: number; nombre: string }>>([]);

  // Filters
  const [agingFilter, setAgingFilter] = useState<'ALL' | '0' | '1-30' | '31+'>('ALL');
  const [search, setSearch] = useState('');

  // Visita GPS form
  const [visitaDv, setVisitaDv] = useState('');
  const [visitaTipoId, setVisitaTipoId] = useState(1);
  const [visitaPromesa, setVisitaPromesa] = useState('');
  const [visitaObs, setVisitaObs] = useState('');
  const [visitaCoords, setVisitaCoords] = useState<{ lat: number; lng: number }>({ lat: 25.4232, lng: -101.0053 });
  const [visitaQrResult, setVisitaQrResult] = useState<{ folioQr: string; noDist: number; fechaRegistro: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashRes, cartRes, colRes, corRes] = await Promise.all([
        fetch('/api/mobile/oficina-virtual?resource=dashboard', { cache: 'no-store' }).then((r) => r.json()),
        fetch('/api/mobile/oficina-virtual?resource=cartera', { cache: 'no-store' }).then((r) => r.json()),
        fetch('/api/mobile/oficina-virtual?resource=colocacion', { cache: 'no-store' }).then((r) => r.json()),
        fetch('/api/mobile/oficina-virtual?resource=cortes', { cache: 'no-store' }).then((r) => r.json()),
      ]);
      if (dashRes?.success) {
        setKpis(dashRes.kpis);
        setTopDvs(dashRes.topDistribuidores || []);
        setTiposGestion(dashRes.tiposGestion || []);
      }
      if (cartRes?.success) {
        setCartera(cartRes.cartera || []);
        if (!visitaDv && cartRes.cartera?.[0]) setVisitaDv(String(cartRes.cartera[0].noDist));
      }
      if (colRes?.success) setColocacion(colRes.colocacion || []);
      if (corRes?.success) setCortes(corRes.cortes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCartera = useMemo(() => {
    return cartera.filter((c) => {
      if (agingFilter === '0' && c.diasAtraso !== 0) return false;
      if (agingFilter === '1-30' && (c.diasAtraso < 1 || c.diasAtraso > 30)) return false;
      if (agingFilter === '31+' && c.diasAtraso <= 30) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return String(c.noDist).includes(q) || c.nombreDistribuidor.toLowerCase().includes(q) || c.sucursal.toLowerCase().includes(q);
      }
      return true;
    });
  }, [cartera, agingFilter, search]);

  const handleCaptureGps = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setVisitaCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
  };

  const handleSubmitVisita = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/mobile/oficina-virtual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'REGISTRAR_VISITA',
        payload: {
          noDist: Number(visitaDv) || 1002,
          tipoGestionId: visitaTipoId,
          lat: visitaCoords.lat,
          lng: visitaCoords.lng,
          montoPromesa: Number(visitaPromesa) || 0,
          observaciones: visitaObs,
        },
      }),
    });
    const json = await res.json();
    if (json?.success && json.visita) {
      setVisitaQrResult(json.visita);
      setVisitaObs('');
      setVisitaPromesa('');
    }
  };

  const maxTopSaldo = Math.max(1, ...topDvs.map((d) => d.saldoActual));

  return (
    <div className="space-y-3 text-xs">
      {/* Sub-Nav Pills (Ballast Mobile Style) */}
      <div className="flex items-center justify-between gap-2 bg-slate-100 p-1 rounded-2xl">
        {[
          { id: 'inicio', label: 'KPIs', icon: BarChart3 },
          { id: 'cartera', label: 'Cartera', icon: Wallet },
          { id: 'visita', label: 'Visita GPS', icon: MapPin },
          { id: 'colocacion', label: 'Colocación', icon: TrendingUp },
          { id: 'cortes', label: 'Cortes', icon: Calendar },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex-1 py-2 px-1.5 rounded-xl text-[11px] font-bold flex flex-col items-center gap-0.5 transition cursor-pointer ${
                tab === t.id ? 'bg-[#0065b0] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INICIO KPIs + BAR CHART */}
      {tab === 'inicio' && (
        <div className="space-y-3">
          <div className="bg-gradient-to-br from-[#0065b0] to-[#1D4ED8] text-white rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                Mi Oficina Virtual · Datos Reales PostgreSQL
              </span>
              <button type="button" onClick={loadData} className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer">
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <p className="text-2xl font-black font-mono">{formatMoney(kpis?.saldoTotalCartera || 0)}</p>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-[10px]">
              <div>
                <p className="text-blue-200">DVs Activas</p>
                <p className="font-mono font-black text-sm">{kpis?.distribuidorasActivas || 0}</p>
              </div>
              <div>
                <p className="text-blue-200">En Mora</p>
                <p className="font-mono font-black text-sm text-amber-300">{kpis?.distribuidorasEnMora || 0}</p>
              </div>
              <div>
                <p className="text-blue-200">Recuperación</p>
                <p className="font-mono font-black text-sm text-emerald-300">{kpis?.porcentajeRecuperacion || 0}%</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-3">
              <p className="text-[10px] font-bold uppercase text-slate-400">Saldo Atrasado</p>
              <p className="text-sm font-black font-mono text-rose-600 mt-0.5">{formatMoney(kpis?.saldoVencido || 0)}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-3">
              <p className="text-[10px] font-bold uppercase text-slate-400">Saldo en Riesgo</p>
              <p className="text-sm font-black font-mono text-amber-600 mt-0.5">{formatMoney(kpis?.saldoEnRiesgo || 0)}</p>
            </div>
          </div>

          {/* Top DVs Bar Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
            <p className="text-[11px] font-extrabold text-slate-800">Mis Mejores Distribuidoras (Cartera Activa)</p>
            <div className="space-y-2">
              {topDvs.map((d) => (
                <div key={d.noDist} className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="font-bold text-slate-700 truncate">#{d.noDist} {d.nombre}</span>
                    <span className="font-mono font-bold text-blue-700">{formatMoney(d.saldoActual)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0065b0] to-[#2563EB] rounded-full"
                      style={{ width: `${Math.max(8, (d.saldoActual / maxTopSaldo) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CARTERA CON AGING */}
      {tab === 'cartera' && (
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar #DV, nombre o sucursal..."
              className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div className="flex gap-1.5">
            {[
              { id: 'ALL', label: 'Todas' },
              { id: '0', label: '0 días' },
              { id: '1-30', label: '1–30d' },
              { id: '31+', label: '+30d' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setAgingFilter(b.id as typeof agingFilter)}
                className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  agingFilter === b.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {filteredCartera.slice(0, 30).map((c) => (
              <div key={c.noDist} className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-black text-slate-900 truncate">#{c.noDist} {c.nombreDistribuidor}</p>
                  <p className="text-[10px] text-slate-500">{c.sucursal} · {c.coordinador}</p>
                </div>
                <div className="text-right shrink-0 font-mono">
                  <p className="font-black text-slate-900">{formatMoney(c.saldoActual)}</p>
                  <p className={`text-[10px] font-bold ${c.diasAtraso > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {c.diasAtraso > 0 ? `${c.diasAtraso}d mora` : 'Al corriente'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: VISITA GPS + QR */}
      {tab === 'visita' && (
        <div className="space-y-3">
          <form onSubmit={handleSubmitVisita} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h4 className="font-black text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-600" /> Registro de Visita en Campo (GPS + QR)
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500"># Distribuidora</label>
                <input
                  required
                  type="number"
                  value={visitaDv}
                  onChange={(e) => setVisitaDv(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Tipo Gestión</label>
                <select
                  value={visitaTipoId}
                  onChange={(e) => setVisitaTipoId(Number(e.target.value))}
                  className="w-full mt-1 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  {(tiposGestion.length > 0 ? tiposGestion : [{ id: 1, nombre: 'Visita Domiciliaria DV' }]).map((t) => (
                    <option key={t.id} value={t.id}>{t.nombre}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Promesa de Pago (MXN, opcional)</label>
              <input
                type="number"
                value={visitaPromesa}
                onChange={(e) => setVisitaPromesa(e.target.value)}
                placeholder="0.00"
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Observaciones de Visita</label>
              <textarea
                required
                rows={2}
                value={visitaObs}
                onChange={(e) => setVisitaObs(e.target.value)}
                placeholder="Ej. Entrega de relación y compromiso de depósito..."
                className="w-full mt-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-2.5">
              <span className="font-mono text-[10px] text-slate-600">
                GPS: {visitaCoords.lat.toFixed(4)}, {visitaCoords.lng.toFixed(4)}
              </span>
              <button type="button" onClick={handleCaptureGps} className="text-[10px] font-bold text-blue-600 cursor-pointer">
                Actualizar GPS
              </button>
            </div>
            <button type="submit" className="w-full py-2.5 bg-[#0065b0] hover:bg-blue-800 text-white rounded-xl font-extrabold cursor-pointer">
              Guardar Visita en PostgreSQL y Generar QR
            </button>
          </form>

          {visitaQrResult && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
              <p className="font-black text-emerald-900">¡Visita Registrada con Comprobante QR!</p>
              <div className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-emerald-200 font-mono font-black text-slate-900">
                <QrCode className="w-5 h-5 text-[#0065b0]" />
                <span>{visitaQrResult.folioQr}</span>
              </div>
              <p className="text-[10px] text-emerald-700">DV #{visitaQrResult.noDist} · Guardado en tabla VisitaMovilGps</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: COLOCACIÓN */}
      {tab === 'colocacion' && (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {colocacion.slice(0, 25).map((c) => (
            <div key={c.noDist} className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between">
              <div className="min-w-0">
                <p className="font-black text-slate-900 truncate">#{c.noDist} {c.nombreDistribuidor}</p>
                <p className="text-[10px] text-slate-500">{c.sucursal} · {c.canjesColocados} canjes</p>
              </div>
              <span className="font-mono font-black text-blue-700 shrink-0">{formatMoney(c.colocado)}</span>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: CORTES */}
      {tab === 'cortes' && (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {cortes.slice(0, 25).map((c) => (
            <div key={c.noDist} className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-black text-slate-900 truncate">#{c.noDist} {c.nombreDistribuidor}</p>
                <p className="text-[10px] font-mono text-slate-500">
                  Cobrar: {formatMoney(c.porCobrar)} · Recup: {formatMoney(c.recuperado)}
                </p>
              </div>
              <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-black shrink-0 ${c.recuperacionPorcentaje >= 90 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                {c.recuperacionPorcentaje}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
