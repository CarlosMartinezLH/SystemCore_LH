'use client';

import React, { useState } from 'react';
import { MessageSquare, PhoneCall, Send, CheckCircle2, FileSpreadsheet, Users } from 'lucide-react';
import * as XLSX from 'xlsx';
import { INITIAL_SMS_LOG, INITIAL_ENCUESTAS } from '@/lib/data/financialData';
import { SmsRegistro, EncuestaTelefonicaItem } from '@/types/financial';

export default function ComunicacionesEncuestasView() {
  const [activeTab, setActiveTab] = useState<'sms_masivo' | 'sms_log' | 'encuestas'>('sms_masivo');
  const [smsLog, setSmsLog] = useState<SmsRegistro[]>(INITIAL_SMS_LOG);
  const [encuestas, setEncuestas] = useState<EncuestaTelefonicaItem[]>(INITIAL_ENCUESTAS);
  const [toast, setToast] = useState<string | null>(null);

  // SMS Mass Composer
  const [targetType, setTargetType] = useState<'DISTRIBUIDOR' | 'CLIENTE_FINAL'>('DISTRIBUIDOR');
  const [sucursal, setSucursal] = useState('SALTILLO');
  const [mensaje, setMensaje] = useState('LanAhora: Te recordamos que tu fecha límite de pronto pago con 18% de bonificación es este corte.');

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  const handleEnviarSmsMasivo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mensaje.trim()) return;
    const nuevo: SmsRegistro = {
      id: `sms-${Date.now()}`,
      fechaHora: new Date().toLocaleString('es-MX'),
      destinatario: targetType === 'DISTRIBUIDOR' ? `LOTE DVs (${sucursal})` : `LOTE CLIENTES FINALES (${sucursal})`,
      telefono: 'ENVÍO MASIVO',
      tipoDestinatario: targetType,
      sucursal,
      mensaje,
      estatus: 'ENVIADO',
      proveedor: 'BOTMAKER',
    };
    setSmsLog((prev) => [nuevo, ...prev]);
    notify(`Campaña SMS enviada vía Botmaker a ${nuevo.destinatario}.`);
  };

  const handleUpdateEncuesta = (id: string, estatus: EncuestaTelefonicaItem['estatusLlamada'], confirma?: boolean) => {
    setEncuestas((prev) =>
      prev.map((e) =>
        e.id === id
          ? {
              ...e,
              estatusLlamada: estatus,
              confirmaRecepcionDinero: confirma ?? e.confirmaRecepcionDinero,
              calificacionServicio: estatus === 'CONTESTADA' ? 5 : e.calificacionServicio,
              agente: 'Operador Core',
              fechaActualizacion: new Date().toLocaleString('es-MX'),
              observacion: estatus === 'CONTESTADA' ? 'Verificación telefónica positiva completada.' : `Estatus actualizado a ${estatus}`,
            }
          : e
      )
    );
    notify(`Encuesta actualizada a ${estatus}.`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            {activeTab === 'encuestas' ? <PhoneCall className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Comunicaciones y Call Center · Paridad Financial
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              SMS Masivos, Clientes Finales y Encuestas Telefónicas
            </h1>
          </div>
        </div>

        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          {[
            { id: 'sms_masivo', label: 'Envío SMS Masivo' },
            { id: 'sms_log', label: 'Bitácora SMS' },
            { id: 'encuestas', label: 'Encuestas Telefónicas' },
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

      {activeTab === 'sms_masivo' && (
        <form onSubmit={handleEnviarSmsMasivo} className="max-w-2xl bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4 text-xs">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" /> Emisión Masiva SMS (distribuidoresMsjMasivos & smsClientesFinales)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Audiencia Objetivo</label>
              <select value={targetType} onChange={(e) => setTargetType(e.target.value as typeof targetType)} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                <option value="DISTRIBUIDOR">Distribuidoras Oficiales (DV)</option>
                <option value="CLIENTE_FINAL">Clientes Finales con Crédito Activo</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Sucursal / Plaza</label>
              <select value={sucursal} onChange={(e) => setSucursal(e.target.value)} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                <option value="TODAS">TODAS LAS SUCURSALES</option>
                <option value="SALTILLO">SALTILLO</option>
                <option value="TORREÓN">TORREÓN</option>
                <option value="GÓMEZ PALACIO">GÓMEZ PALACIO</option>
                <option value="MONCLOVA">MONCLOVA</option>
              </select>
            </div>
          </div>
          <div>
            <div className="flex justify-between">
              <label className="text-[10px] font-bold uppercase text-slate-500">Contenido del SMS</label>
              <span className="text-[10px] font-mono text-slate-400">{mensaje.length} / 160 caracteres</span>
            </div>
            <textarea
              rows={3}
              maxLength={160}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Despachar SMS Masivo
          </button>
        </form>
      )}

      {activeTab === 'sms_log' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase text-slate-700">Historial de SMS Enviados (smsListado)</h3>
            <button
              type="button"
              onClick={() => {
                const ws = XLSX.utils.json_to_sheet(smsLog);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, 'SMS_Log');
                XLSX.writeFile(wb, 'Bitacora_SMS_LanAhora.xlsx');
              }}
              className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left">Fecha / Hora</th>
                  <th className="px-3 py-2 text-left">Destinatario / Teléfono</th>
                  <th className="px-3 py-2 text-left">Tipo / Sucursal</th>
                  <th className="px-3 py-2 text-left">Mensaje</th>
                  <th className="px-3 py-2 text-center">Estatus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {smsLog.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-slate-600">{s.fechaHora}</td>
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-800">{s.destinatario}</div>
                      <div className="text-[10px] font-mono text-slate-500">{s.telefono}</div>
                    </td>
                    <td className="px-3 py-2 text-[11px]">{s.tipoDestinatario} · {s.sucursal}</td>
                    <td className="px-3 py-2 text-slate-700 max-w-md">{s.mensaje}</td>
                    <td className="px-3 py-2 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        {s.estatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'encuestas' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left">Campaña</th>
                  <th className="px-3 py-2.5 text-left">Cliente / Teléfono</th>
                  <th className="px-3 py-2.5 text-left">Distribuidora</th>
                  <th className="px-3 py-2.5 text-center">Estatus Llamada</th>
                  <th className="px-3 py-2.5 text-left">Observaciones</th>
                  <th className="px-3 py-2.5 text-right">Registrar Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {encuestas.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-bold text-slate-800">{e.campania}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">{e.clienteNombre}</div>
                      <div className="text-[10px] font-mono text-blue-600">{e.telefono}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">#{e.noDist} {e.distribuidorNombre}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          e.estatusLlamada === 'CONTESTADA'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : e.estatusLlamada === 'PENDIENTE'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {e.estatusLlamada}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 max-w-xs">{e.observacion || 'Sin llamadas aún'}</td>
                    <td className="px-3 py-2.5 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateEncuesta(e.id, 'CONTESTADA', true)}
                        className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                      >
                        Confirmó Dinero
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateEncuesta(e.id, 'NO_CONTESTA')}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                      >
                        No Contesta
                      </button>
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
