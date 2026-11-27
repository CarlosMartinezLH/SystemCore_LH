'use client';

import React, { useState, useEffect } from 'react';
import {
  Send,
  Smartphone,
  FileCheck2,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  MessageSquare,
  FileText,
  ArrowRight,
  Eye,
  X,
  Search,
  RefreshCw,
} from 'lucide-react';
import {
  INITIAL_SOLICITUDES_DISPERSION,
  INITIAL_SOLICITUDES_DIGITALES,
  INITIAL_BURO_SOLICITUDES,
} from '@/lib/data/financialData';
import {
  SolicitudDispersion,
  EtapaDispersion4,
  SolicitudDigitalCredito,
  SolicitudBuroItem,
} from '@/types/financial';
import { formatMoney } from '@/lib/utils/formatters';

interface Props {
  initialTab?: 'dispersiones' | 'digitales' | 'buro';
}

const ETAPA_ORDER: EtapaDispersion4[] = ['POR_MANDAR', 'POR_AUDITAR', 'POR_DISPERSAR', 'FINALIZADO'];

export default function BandejaOperacionesView({ initialTab = 'dispersiones' }: Props) {
  const [activeTab, setActiveTab] = useState<'dispersiones' | 'digitales' | 'buro'>(initialTab);
  const [dispersiones, setDispersiones] = useState<SolicitudDispersion[]>(INITIAL_SOLICITUDES_DISPERSION);
  const [etapaFilter, setEtapaFilter] = useState<string>('TODAS');
  const [digitales, setDigitales] = useState<SolicitudDigitalCredito[]>(INITIAL_SOLICITUDES_DIGITALES);
  const [selectedDigital, setSelectedDigital] = useState<SolicitudDigitalCredito | null>(null);
  const [buroList, setBuroList] = useState<SolicitudBuroItem[]>(INITIAL_BURO_SOLICITUDES);

  useEffect(() => {
    fetch('/api/financial/data?module=buro', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.buro) && json.buro.length > 0) {
          setBuroList(json.buro);
        }
      })
      .catch(() => {});
  }, []);
  const [buroSubTab, setBuroSubTab] = useState<'activas' | 'historicos'>('activas');
  const [nipInputs, setNipInputs] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  // === BANDEJA 4 ETAPAS (SolicitudesCreditos.aspx) ===
  const advanceEtapa = (id: string) => {
    setDispersiones((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const idx = ETAPA_ORDER.indexOf(item.etapa);
        if (idx < 0 || idx >= ETAPA_ORDER.length - 1) return item;
        const nextEtapa = ETAPA_ORDER[idx + 1];
        const claveRastreo =
          nextEtapa === 'FINALIZADO' ? `LAN${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${Math.floor(100000 + Math.random() * 899999)}` : item.claveRastreo;
        notify(`Dispersión ${item.creditoId} avanzada a etapa ${nextEtapa.replace('_', ' ')}.`);
        return { ...item, etapa: nextEtapa, claveRastreo };
      })
    );
  };

  const rejectDispersion = (id: string) => {
    setDispersiones((prev) =>
      prev.map((item) => (item.id === id ? { ...item, etapa: 'RECHAZADO', observaciones: 'Rechazada en auditoría de dispersión' } : item))
    );
    notify('Solicitud de dispersión marcada como RECHAZADA.');
  };

  // === BANDEJA BURÓ (bandejaBuro.aspx & bandejaBuroHistoricos.aspx) ===
  const handleEnviarNip = (id: string) => {
    const code = String(Math.floor(100000 + Math.random() * 899999));
    setBuroList((prev) =>
      prev.map((b) => (b.id === id ? { ...b, nipEnviado: true, nipCodigo: code, observaciones: `SMS NIP ${code} enviado al cliente` } : b))
    );
    notify(`SMS con NIP de autorización (${code}) enviado.`);
  };

  const handleConfirmarNipYConsultar = (b: SolicitudBuroItem) => {
    const entered = (nipInputs[b.id] || b.nipCodigo || '').trim();
    if (!entered) return;
    const score = Math.floor(610 + Math.random() * 115);
    setBuroList((prev) =>
      prev.map((item) =>
        item.id === b.id
          ? {
              ...item,
              nipConfirmado: true,
              estatus: 'CONSULTADO',
              scoreBuro: score,
              mopMaximo: score > 660 ? 'MOP-01' : 'MOP-02',
              cuentasAbiertas: 4,
              saldoActualBuro: 18500,
              saldoVencidoBuro: 0,
              fechaConsulta: new Date().toLocaleString('es-MX'),
              observaciones: `Consulta Buró REST completada (Score ${score}). Lista para dictamen.`,
            }
          : item
      )
    );
    notify(`NIP confirmado y consulta a Buró de Crédito completada (Score: ${score}).`);
  };

  const handleDictaminarBuro = (id: string, dictamen: 'APROBADO' | 'RECHAZADO') => {
    setBuroList((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              estatus: dictamen === 'APROBADO' ? 'DICTAMINADO' : 'RECHAZADO',
              dictamen,
              perfilAsignado: dictamen === 'APROBADO' ? 'D-AAA ($150,000)' : 'NO SUJETO',
            }
          : item
      )
    );
    notify(`Dictamen de Buró guardado como ${dictamen}.`);
  };

  const filteredBuro = buroList.filter((b) => {
    const isHist = b.estatus === 'DICTAMINADO' || b.estatus === 'RECHAZADO';
    if (buroSubTab === 'activas' && isHist) return false;
    if (buroSubTab === 'historicos' && !isHist) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return b.nombreCompleto.toLowerCase().includes(q) || b.curp.toLowerCase().includes(q) || b.folio.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            {activeTab === 'dispersiones' ? (
              <Send className="w-5 h-5" />
            ) : activeTab === 'digitales' ? (
              <Smartphone className="w-5 h-5" />
            ) : (
              <FileCheck2 className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Bandejas Operativas · Financial Core
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              {activeTab === 'dispersiones'
                ? 'Bandeja de Dispersiones (Flujo 4 Etapas)'
                : activeTab === 'digitales'
                ? 'Bandeja de Solicitudes Digitales'
                : 'Bandeja de Buró de Crédito y Dictamen'}
            </h1>
          </div>
        </div>

        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          {[
            { id: 'dispersiones', label: 'Dispersiones (4 Etapas)' },
            { id: 'digitales', label: 'Solicitudes Digitales' },
            { id: 'buro', label: 'Buró de Crédito' },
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
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TAB 1: BANDEJA DE DISPERSIONES 4 ETAPAS */}
      {activeTab === 'dispersiones' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {ETAPA_ORDER.map((et) => {
              const items = dispersiones.filter((d) => d.etapa === et);
              const total = items.reduce((s, x) => s + x.monto, 0);
              return (
                <button
                  key={et}
                  type="button"
                  onClick={() => setEtapaFilter(etapaFilter === et ? 'TODAS' : et)}
                  className={`text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                    etapaFilter === et ? 'bg-blue-50 border-blue-400 shadow-xs' : 'bg-white border-slate-200/80 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-[10px] font-extrabold uppercase text-slate-400">{et.replace('_', ' ')}</p>
                  <div className="flex items-baseline justify-between mt-1">
                    <span className="text-xl font-black font-mono text-slate-900">{items.length}</span>
                    <span className="text-xs font-mono font-bold text-blue-700">{formatMoney(total)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Crédito / Vale</th>
                    <th className="px-3 py-2.5 text-left">Cliente & DV</th>
                    <th className="px-3 py-2.5 text-left">Banco / CLABE</th>
                    <th className="px-3 py-2.5 text-right">Monto</th>
                    <th className="px-3 py-2.5 text-center">Etapa Actual</th>
                    <th className="px-3 py-2.5 text-right">Acción de Flujo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dispersiones
                    .filter((d) => etapaFilter === 'TODAS' || d.etapa === etapaFilter)
                    .map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-mono">
                          <div className="font-bold text-slate-900">{d.creditoId}</div>
                          <div className="text-[10px] text-slate-500">{d.folioVale} · {d.sucursal}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-800">{d.clienteNombre}</div>
                          <div className="text-[10px] text-slate-500">DV #{d.noDist} {d.distribuidorNombre}</div>
                        </td>
                        <td className="px-3 py-2.5 font-mono">
                          <div className="font-semibold text-slate-700">{d.banco}</div>
                          <div className="text-[10px] text-slate-500">{d.clabe}</div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-extrabold text-slate-900">{formatMoney(d.monto)}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                              d.etapa === 'FINALIZADO'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : d.etapa === 'RECHAZADO'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : d.etapa === 'POR_DISPERSAR'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {d.etapa.replace('_', ' ')}
                          </span>
                          {d.claveRastreo && <div className="text-[9px] font-mono text-emerald-700 mt-0.5">{d.claveRastreo}</div>}
                        </td>
                        <td className="px-3 py-2.5 text-right space-x-1.5">
                          {d.etapa !== 'FINALIZADO' && d.etapa !== 'RECHAZADO' && (
                            <>
                              <button
                                type="button"
                                onClick={() => advanceEtapa(d.id)}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>
                                  {d.etapa === 'POR_MANDAR'
                                    ? 'Mandar a Auditoría'
                                    : d.etapa === 'POR_AUDITAR'
                                    ? 'Autorizar Dispersión'
                                    : 'Dispersar y Finalizar'}
                                </span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => rejectDispersion(d.id)}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                Rechazar
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SOLICITUDES DIGITALES */}
      {activeTab === 'digitales' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left">Folio Digital / Origen</th>
                  <th className="px-3 py-2.5 text-left">Cliente & CURP</th>
                  <th className="px-3 py-2.5 text-left">Distribuidora</th>
                  <th className="px-3 py-2.5 text-right">Monto</th>
                  <th className="px-3 py-2.5 text-left">Último Evento</th>
                  <th className="px-3 py-2.5 text-center">Estatus</th>
                  <th className="px-3 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {digitales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono">
                      <div className="font-bold text-slate-900">{s.folioDigital}</div>
                      <div className="text-[10px] text-blue-600 font-bold">{s.origen}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-800">{s.clienteNombre}</div>
                      <div className="text-[10px] font-mono text-slate-500">{s.clienteCurp}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">#{s.noDist} {s.distribuidorNombre}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold">{formatMoney(s.monto)}</td>
                    <td className="px-3 py-2.5 text-slate-600 max-w-xs truncate">{s.ultimoEvento}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          s.estatus === 'DESEMBOLSADO'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : s.estatus === 'CANCELADA'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {s.estatus}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setSelectedDigital(s)}
                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> Logs & Docs
                      </button>
                      {s.estatus !== 'DESEMBOLSADO' && s.estatus !== 'CANCELADA' && (
                        <button
                          type="button"
                          onClick={() => {
                            setDigitales((prev) =>
                              prev.map((x) => (x.id === s.id ? { ...x, estatus: 'CANCELADA', ultimoEvento: 'Cancelada manualmente desde Bandeja Digital' } : x))
                            );
                            notify(`Solicitud digital ${s.folioDigital} cancelada.`);
                          }}
                          className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BANDEJA DE BURÓ DE CRÉDITO */}
      {activeTab === 'buro' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg text-xs font-bold">
              <button
                type="button"
                onClick={() => setBuroSubTab('activas')}
                className={`px-3 py-1.5 rounded-md cursor-pointer ${buroSubTab === 'activas' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'}`}
              >
                Bandeja Activa
              </button>
              <button
                type="button"
                onClick={() => setBuroSubTab('historicos')}
                className={`px-3 py-1.5 rounded-md cursor-pointer ${buroSubTab === 'historicos' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'}`}
              >
                Históricos Dictaminados
              </button>
            </div>
            <div className="relative w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar folio, nombre o CURP..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Folio / Tipo</th>
                    <th className="px-3 py-2.5 text-left">Solicitante</th>
                    <th className="px-3 py-2.5 text-center">Autorización NIP SMS</th>
                    <th className="px-3 py-2.5 text-center">Score / MOP</th>
                    <th className="px-3 py-2.5 text-right">Saldo / Vencido</th>
                    <th className="px-3 py-2.5 text-center">Estatus</th>
                    <th className="px-3 py-2.5 text-right">Acciones Buró</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBuro.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono">
                        <div className="font-bold text-slate-900">{b.folio}</div>
                        <div className="text-[10px] text-slate-500">{b.tipoPersona} · {b.sucursal}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-800">{b.nombreCompleto}</div>
                        <div className="text-[10px] font-mono text-slate-500">{b.curp} · Tel {b.telefono}</div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {b.nipConfirmado ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            ✓ NIP Confirmado
                          </span>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="text"
                              placeholder={b.nipCodigo || 'NIP 6 díg.'}
                              value={nipInputs[b.id] || ''}
                              onChange={(e) => setNipInputs({ ...nipInputs, [b.id]: e.target.value })}
                              className="w-20 px-2 py-1 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => handleEnviarNip(b.id)}
                              title="Reenviar SMS NIP"
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono">
                        {b.scoreBuro ? (
                          <>
                            <span className={`font-black ${b.scoreBuro >= 640 ? 'text-emerald-700' : 'text-rose-600'}`}>{b.scoreBuro}</span>
                            <span className="text-[10px] text-slate-500 ml-1">({b.mopMaximo})</span>
                          </>
                        ) : (
                          <span className="text-slate-400">Sin consulta</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">
                        {b.saldoActualBuro !== undefined ? (
                          <>
                            <div>{formatMoney(b.saldoActualBuro)}</div>
                            <div className="text-[10px] text-rose-600">{formatMoney(b.saldoVencidoBuro || 0)} venc.</div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            b.estatus === 'DICTAMINADO'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : b.estatus === 'RECHAZADO'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : b.estatus === 'CONSULTADO'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {b.estatus}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-1">
                        {b.estatus === 'PENDIENTE_NIP' && (
                          <button
                            type="button"
                            onClick={() => handleConfirmarNipYConsultar(b)}
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" /> Confirmar NIP y Consultar
                          </button>
                        )}
                        {b.estatus === 'CONSULTADO' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDictaminarBuro(b.id, 'APROBADO')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              Aprobar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDictaminarBuro(b.id, 'RECHAZADO')}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              Rechazar
                            </button>
                          </>
                        )}
                        {(b.estatus === 'DICTAMINADO' || b.estatus === 'RECHAZADO') && (
                          <span className="text-[11px] font-bold text-slate-600">{b.perfilAsignado}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Logs & Docs for Solicitudes Digitales */}
      {selectedDigital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-slate-400">Expediente Digital S3 & Bitácora</p>
                <h3 className="text-sm font-black text-slate-900">
                  {selectedDigital.folioDigital} · {selectedDigital.clienteNombre}
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedDigital(null)} className="p-1 rounded-lg hover:bg-slate-200 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <h4 className="font-extrabold uppercase text-[10px] text-slate-500 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-blue-600" /> Documentos Digitales
                </h4>
                {selectedDigital.documentos.map((doc, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{doc.nombre}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        doc.estatus === 'APROBADO'
                          ? 'bg-emerald-50 text-emerald-700'
                          : doc.estatus === 'RECHAZADO'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {doc.estatus}
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <h4 className="font-extrabold uppercase text-[10px] text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> Bitácora de Procesamiento
                </h4>
                {selectedDigital.logs.map((lg, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                      <span className="font-bold text-blue-700">{lg.evento}</span>
                      <span>{lg.fecha}</span>
                    </div>
                    <p className="text-slate-700 mt-1">{lg.detalle}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
