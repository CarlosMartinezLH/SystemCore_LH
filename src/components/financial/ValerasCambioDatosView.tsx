'use client';

import React, { useState, useEffect } from 'react';
import {
  Ticket,
  UserCog,
  BookOpen,
  Target,
  Plus,
  CheckCircle2,
  XCircle,
  MapPin,
  FileSpreadsheet,
  ArrowRight,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  INITIAL_VALERAS,
  INITIAL_CAMBIOS_DATOS,
  INITIAL_NOTAS_CONTRATO,
  INITIAL_METAS_COLOCACION,
} from '@/lib/data/financialData';
import {
  ValeraInventario,
  SolicitudCambioDatos,
  NotaContratoGlobal,
  MetaColocacionSucursal,
} from '@/types/financial';
import { formatMoney } from '@/lib/utils/formatters';

interface Props {
  initialTab?: 'valeras' | 'cambio_datos' | 'notas_contrato' | 'metas';
}

export default function ValerasCambioDatosView({ initialTab = 'valeras' }: Props) {
  const [activeTab, setActiveTab] = useState<'valeras' | 'cambio_datos' | 'notas_contrato' | 'metas'>(initialTab);
  const [valeras, setValeras] = useState<ValeraInventario[]>(INITIAL_VALERAS);
  const [cambios, setCambios] = useState<SolicitudCambioDatos[]>(INITIAL_CAMBIOS_DATOS);
  const [notas, setNotas] = useState<NotaContratoGlobal[]>(INITIAL_NOTAS_CONTRATO);

  useEffect(() => {
    fetch('/api/financial/data?module=valeras_notas', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success) {
          if (Array.isArray(json.valeras) && json.valeras.length > 0) setValeras(json.valeras);
          if (Array.isArray(json.notas) && json.notas.length > 0) setNotas(json.notas);
        }
      })
      .catch(() => {});
  }, []);
  const [metas, setMetas] = useState<MetaColocacionSucursal[]>(INITIAL_METAS_COLOCACION);
  const [toast, setToast] = useState<string | null>(null);

  // New Valera Batch Modal
  const [valeraModalOpen, setValeraModalOpen] = useState(false);
  const [newValera, setNewValera] = useState({ serie: 'VL-SLT-2026', folioInicial: '50601', cantidad: '50', sucursal: 'SALTILLO', noDist: '' });

  // New Note Modal
  const [notaModalOpen, setNotaModalOpen] = useState(false);
  const [newNota, setNewNota] = useState({
    noDist: '1002',
    distribuidorNombre: 'BERTHA ALICIA TELLO LARA',
    sucursal: 'SALTILLO',
    tipoNota: 'COBRANZA' as NotaContratoGlobal['tipoNota'],
    comentario: '',
    montoPromesa: '',
  });

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  const handleAddValera = (e: React.FormEvent) => {
    e.preventDefault();
    const ini = Number(newValera.folioInicial) || 50601;
    const qty = Number(newValera.cantidad) || 50;
    const item: ValeraInventario = {
      id: `val-${Date.now()}`,
      serie: newValera.serie.toUpperCase(),
      folioInicial: ini,
      folioFinal: ini + qty - 1,
      cantidadVales: qty,
      valesUsados: 0,
      valesCancelados: 0,
      sucursal: newValera.sucursal,
      noDist: newValera.noDist ? Number(newValera.noDist) : undefined,
      distribuidorNombre: newValera.noDist ? `DISTRIBUIDORA #${newValera.noDist}` : undefined,
      estatus: newValera.noDist ? 'ASIGNADA_DV' : 'ASIGNADA_SUCURSAL',
      fechaRegistro: new Date().toLocaleDateString('es-MX'),
      fechaAsignacion: new Date().toLocaleDateString('es-MX'),
      usuarioRegistra: 'Administrador Core',
    };
    setValeras((prev) => [item, ...prev]);
    setValeraModalOpen(false);
    notify(`Valera ${item.serie} (${item.folioInicial}–${item.folioFinal}) registrada en inventario.`);
  };

  const handleResolverCambio = (id: string, estatus: 'AUTORIZADA' | 'RECHAZADA') => {
    setCambios((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              estatus,
              revisadoPor: 'Administrador Core',
              fechaRevision: new Date().toLocaleString('es-MX'),
              comentarioRevision: estatus === 'AUTORIZADA' ? 'Cambio aplicado al padrón maestro' : 'Rechazado por falta de soporte documental',
            }
          : c
      )
    );
    notify(`Solicitud de cambio de datos marcada como ${estatus}.`);
  };

  const handleAddNota = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNota.comentario.trim()) return;
    const item: NotaContratoGlobal = {
      id: `nc-${Date.now()}`,
      contratoId: Number(newNota.noDist) * 100 + 1,
      noDist: Number(newNota.noDist) || 1002,
      distribuidorNombre: newNota.distribuidorNombre.toUpperCase(),
      sucursal: newNota.sucursal,
      coordinador: 'MARÍA GUADALUPE AGUILERA',
      tipoNota: newNota.tipoNota,
      comentario: newNota.comentario,
      usuario: 'Administrador Core',
      fechaHora: new Date().toLocaleString('es-MX'),
      montoPromesa: newNota.montoPromesa ? Number(newNota.montoPromesa) : undefined,
    };
    setNotas((prev) => [item, ...prev]);
    setNotaModalOpen(false);
    setNewNota({ ...newNota, comentario: '', montoPromesa: '' });
    notify(`Nota registrada en contrato #${item.contratoId}.`);
  };

  const handleExportCurrent = () => {
    const data =
      activeTab === 'valeras'
        ? valeras
        : activeTab === 'cambio_datos'
        ? cambios
        : activeTab === 'notas_contrato'
        ? notas
        : metas;
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, activeTab.toUpperCase());
    XLSX.writeFile(wb, `LanAhora_${activeTab}.xlsx`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            {activeTab === 'valeras' ? (
              <Ticket className="w-5 h-5" />
            ) : activeTab === 'cambio_datos' ? (
              <UserCog className="w-5 h-5" />
            ) : activeTab === 'notas_contrato' ? (
              <BookOpen className="w-5 h-5" />
            ) : (
              <Target className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Control Operativo · Paridad Financial
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              {activeTab === 'valeras'
                ? 'Inventario y Asignación de Valeras Físicas'
                : activeTab === 'cambio_datos'
                ? 'Bandeja de Autorización de Cambio de Datos'
                : activeTab === 'notas_contrato'
                ? 'Todas las Notas de Contrato y Seguimiento'
                : 'Metas de Colocación y Cobranza por Sucursal'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
            {[
              { id: 'valeras', label: 'Valeras' },
              { id: 'cambio_datos', label: 'Cambio Datos' },
              { id: 'notas_contrato', label: 'Notas Contrato' },
              { id: 'metas', label: 'Metas' },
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
          {activeTab === 'valeras' && (
            <button
              type="button"
              onClick={() => setValeraModalOpen(true)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Registrar Lote Valeras
            </button>
          )}
          {activeTab === 'notas_contrato' && (
            <button
              type="button"
              onClick={() => setNotaModalOpen(true)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nueva Nota
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCurrent}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TAB 1: INVENTARIO VALERAS */}
      {activeTab === 'valeras' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left">Serie & Rango Folios</th>
                  <th className="px-3 py-2.5 text-left">Sucursal</th>
                  <th className="px-3 py-2.5 text-left">Distribuidora Asignada</th>
                  <th className="px-3 py-2.5 text-center">Uso (Usados / Cancel. / Total)</th>
                  <th className="px-3 py-2.5 text-center">Estatus</th>
                  <th className="px-3 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {valeras.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono">
                      <div className="font-bold text-slate-900">{v.serie}</div>
                      <div className="text-[11px] text-blue-700 font-bold">
                        {v.folioInicial} — {v.folioFinal}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700">{v.sucursal}</td>
                    <td className="px-3 py-2.5">
                      {v.noDist ? (
                        <>
                          <span className="font-mono font-bold text-blue-700">#{v.noDist}</span>{' '}
                          <span className="text-slate-700">{v.distribuidorNombre}</span>
                        </>
                      ) : (
                        <span className="text-slate-400 italic">Sin asignar a DV</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono">
                      <span className="font-bold text-slate-900">{v.valesUsados}</span> /{' '}
                      <span className="text-rose-600">{v.valesCancelados}</span> /{' '}
                      <span className="text-slate-500">{v.cantidadVales}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          v.estatus === 'ASIGNADA_DV'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : v.estatus === 'ASIGNADA_SUCURSAL'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : v.estatus === 'EN_ALMACEN'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {v.estatus.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1">
                      {!v.noDist && v.estatus !== 'CANCELADA' && (
                        <button
                          type="button"
                          onClick={() => {
                            setValeras((prev) =>
                              prev.map((x) =>
                                x.id === v.id
                                  ? { ...x, noDist: 1002, distribuidorNombre: 'BERTHA ALICIA TELLO LARA', estatus: 'ASIGNADA_DV', fechaAsignacion: new Date().toLocaleDateString('es-MX') }
                                  : x
                              )
                            );
                            notify(`Valera ${v.serie} (${v.folioInicial}-${v.folioFinal}) asignada a DV #1002.`);
                          }}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          Asignar a DV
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

      {/* TAB 2: BANDEJA CAMBIO DE DATOS */}
      {activeTab === 'cambio_datos' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left">Persona / Sucursal</th>
                  <th className="px-3 py-2.5 text-left">Campo Solicitado</th>
                  <th className="px-3 py-2.5 text-left">Cambio (Anterior → Nuevo)</th>
                  <th className="px-3 py-2.5 text-left">Motivo & Solicitante</th>
                  <th className="px-3 py-2.5 text-center">Estatus</th>
                  <th className="px-3 py-2.5 text-right">Dictamen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cambios.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">#{c.personaId} {c.nombrePersona}</div>
                      <div className="text-[10px] font-mono text-slate-500">{c.curp} · {c.sucursal}</div>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-blue-700">{c.campoCambio}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap font-mono text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 line-through">{c.valorAnterior}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold">{c.valorNuevo}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 max-w-xs">
                      <div>{c.motivo}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Por {c.solicitadoPor} · {c.fechaSolicitud}</div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          c.estatus === 'AUTORIZADA'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : c.estatus === 'RECHAZADA'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {c.estatus}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1">
                      {c.estatus === 'PENDIENTE' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleResolverCambio(c.id, 'AUTORIZADA')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Autorizar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolverCambio(c.id, 'RECHAZADA')}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" /> Rechazar
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-500">{c.revisadoPor}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TODAS LAS NOTAS DE CONTRATO */}
      {activeTab === 'notas_contrato' && (
        <div className="space-y-3">
          {notas.map((n) => (
            <div key={n.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold">
                    {n.tipoNota}
                  </span>
                  <span className="font-mono font-bold text-xs text-slate-900">
                    Contrato #{n.contratoId} · DV #{n.noDist} {n.distribuidorNombre}
                  </span>
                  <span className="text-[11px] text-slate-500">({n.sucursal} · {n.coordinador})</span>
                </div>
                <p className="text-xs text-slate-700">{n.comentario}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span>Registrado por <strong>{n.usuario}</strong> el <span className="font-mono">{n.fechaHora}</span></span>
                  {n.montoPromesa && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-mono font-bold">
                      Promesa: {formatMoney(n.montoPromesa)} {n.fechaPromesa ? `(${n.fechaPromesa})` : ''}
                    </span>
                  )}
                  {n.lat && n.lng && (
                    <span className="inline-flex items-center gap-1 text-blue-600 font-mono">
                      <MapPin className="w-3 h-3" /> {n.lat.toFixed(4)}, {n.lng.toFixed(4)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: METAS DE COLOCACIÓN */}
      {activeTab === 'metas' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left">Sucursal / Zona</th>
                  <th className="px-3 py-2.5 text-left">Periodo</th>
                  <th className="px-3 py-2.5 text-right">Meta Colocación</th>
                  <th className="px-3 py-2.5 text-right">Colocación Real</th>
                  <th className="px-3 py-2.5 text-center">Avance Colocación</th>
                  <th className="px-3 py-2.5 text-center">DVs Nuevas</th>
                  <th className="px-3 py-2.5 text-center">Cobranza Real vs Meta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metas.map((m) => {
                  const pct = Math.min(120, Math.round((m.colocacionReal / m.metaColocacion) * 100));
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-900">{m.sucursal}</div>
                        <div className="text-[10px] text-slate-500">{m.zona}</div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{m.periodo}</td>
                      <td className="px-3 py-2.5 text-right font-mono">
                        <input
                          type="number"
                          value={m.metaColocacion}
                          onChange={(e) =>
                            setMetas((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, metaColocacion: Number(e.target.value) || 1 } : x))
                            )
                          }
                          className="w-28 text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-extrabold text-blue-700">{formatMoney(m.colocacionReal)}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2 justify-center">
                          <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : pct >= 85 ? 'bg-blue-600' : 'bg-amber-500'}`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold">{pct}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold">
                        {m.distribuidorasNuevasReales} / {m.metaDistribuidorasNuevas}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono">
                        <span className={`font-extrabold ${m.cobranzaRealPorc >= m.metaCobranzaPorc ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {m.cobranzaRealPorc}%
                        </span>{' '}
                        <span className="text-slate-400">/ {m.metaCobranzaPorc}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Alta Valera */}
      {valeraModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form onSubmit={handleAddValera} className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Registrar Lote de Valeras</h3>
              <button type="button" onClick={() => setValeraModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-200 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Serie</label>
                <input required type="text" value={newValera.serie} onChange={(e) => setNewValera({ ...newValera, serie: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">Folio Inicial</label>
                  <input required type="number" value={newValera.folioInicial} onChange={(e) => setNewValera({ ...newValera, folioInicial: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">Cantidad Vales</label>
                  <input required type="number" value={newValera.cantidad} onChange={(e) => setNewValera({ ...newValera, cantidad: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">Sucursal</label>
                  <select value={newValera.sucursal} onChange={(e) => setNewValera({ ...newValera, sucursal: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <option value="SALTILLO">SALTILLO</option>
                    <option value="TORREÓN">TORREÓN</option>
                    <option value="GÓMEZ PALACIO">GÓMEZ PALACIO</option>
                    <option value="MONCLOVA">MONCLOVA</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">#DV (Opcional)</label>
                  <input type="number" placeholder="Dejar vacío para bodega" value={newValera.noDist} onChange={(e) => setNewValera({ ...newValera, noDist: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono" />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setValeraModalOpen(false)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold cursor-pointer">Cancelar</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">Guardar Lote</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Nueva Nota */}
      {notaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form onSubmit={handleAddNota} className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Nueva Nota de Contrato</h3>
              <button type="button" onClick={() => setNotaModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-200 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">No. Distribuidor</label>
                  <input required type="number" value={newNota.noDist} onChange={(e) => setNewNota({ ...newNota, noDist: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">Tipo de Nota</label>
                  <select value={newNota.tipoNota} onChange={(e) => setNewNota({ ...newNota, tipoNota: e.target.value as NotaContratoGlobal['tipoNota'] })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <option value="COBRANZA">COBRANZA</option>
                    <option value="PROMESA_PAGO">PROMESA PAGO</option>
                    <option value="VISITA_DOMICILIARIA">VISITA DOMICILIARIA</option>
                    <option value="CONVENIO">CONVENIO</option>
                    <option value="LEGAL">LEGAL</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Monto Promesa (Opcional)</label>
                <input type="number" value={newNota.montoPromesa} onChange={(e) => setNewNota({ ...newNota, montoPromesa: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500">Comentario / Gestión</label>
                <textarea required rows={3} value={newNota.comentario} onChange={(e) => setNewNota({ ...newNota, comentario: e.target.value })} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setNotaModalOpen(false)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold cursor-pointer">Cancelar</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">Registrar Nota</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
