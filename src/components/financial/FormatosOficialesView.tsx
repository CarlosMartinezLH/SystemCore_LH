'use client';

import React, { useState } from 'react';
import { Printer, ExternalLink, FileText, ShieldCheck, CheckCircle2, Copy } from 'lucide-react';
import { useCoreSync } from '@/context/CoreSyncContext';
import { formatMoney } from '@/lib/utils/formatters';

interface FormatoDoc {
  repId: number;
  clave: string;
  titulo: string;
  descripcion: string;
  publicRoute?: string;
}

const FORMATOS_OFICIALES: FormatoDoc[] = [
  { repId: 2, clave: 'REP-2 / rel.aspx', titulo: 'Relación de Pago Quincenal Oficial', descripcion: 'Estado de corte quincenal con desglose de vales, seguro, bonificación 18% y referencias STP/PayNet.', publicRoute: '/rel?dv=1002' },
  { repId: 5, clave: 'REP-5 / rec.aspx', titulo: 'Recibos de Pago Cliente Final (v2)', descripcion: 'Talonario imprimible de recibos por quincena para entrega a clientes finales de la distribuidora.', publicRoute: '/rec?dv=1002' },
  { repId: 7, clave: 'REP-7', titulo: 'Pagaré de Distribuidora (SOFOM)', descripcion: 'Título de crédito legal por el monto de la línea autorizada y firma de aval/cónyuge.' },
  { repId: 17, clave: 'REP-17', titulo: 'Contrato de Apertura de Crédito DV SOFOM', descripcion: 'Contrato maestro con carátula CONDUSEF, cláusulas de disposiciones y tabla de comisiones.' },
  { repId: 12, clave: 'REP-12', titulo: 'Kit de Desembolso / Carátula de Crédito', descripcion: 'Paquete imprimible de canje: carátula, tabla de amortización y acuse de dispersión SPEI.' },
  { repId: 14, clave: 'REP-14', titulo: 'Recibo de Entrega de Valera Física', descripcion: 'Acuse formal de entrega de folios de valera física a Distribuidora con serie y rango.' },
  { repId: 18, clave: 'REP-18', titulo: 'Carta Declaratoria Prestanombres', descripcion: 'Declaración bajo protesta de decir verdad del cliente final conforme a lineamientos PLD/FT.' },
  { repId: 19, clave: 'REP-19', titulo: 'Carta de Liquidación Anticipada Cliente Final', descripcion: 'Cálculo oficial de saldo a liquidar hoy con condonación proporcional de intereses no devengados.' },
  { repId: 23, clave: 'REP-23', titulo: 'Formato Tercer Autorizado / Verificación', descripcion: 'Autorización de tercero y formato de verificación domiciliaria de crédito.' },
  { repId: 28, clave: 'REP-28', titulo: 'Certificado de Seguro de Crédito y Vida', descripcion: 'Póliza individual de protección de saldo deudor asociada al crédito vigente.' },
];

export default function FormatosOficialesView() {
  const { distribuidores } = useCoreSync();
  const [selectedDvNo, setSelectedDvNo] = useState<number>(distribuidores[0]?.noDist || 1002);
  const [selectedDoc, setSelectedDoc] = useState<FormatoDoc>(FORMATOS_OFICIALES[0]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const dv = distribuidores.find((d) => d.noDist === selectedDvNo) || distribuidores[0];

  const handleCopyPublic = (path: string) => {
    const full = `${typeof window !== 'undefined' ? window.location.origin : ''}${path.replace('1002', String(selectedDvNo))}`;
    navigator.clipboard?.writeText(full);
    setCopiedUrl(full);
    setTimeout(() => setCopiedUrl(null), 3000);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Centro de Impresión · Paridad 28 XtraReports + /rel y /rec Públicos
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              Formatos Oficiales, Contratos y Descargas Públicas
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedDvNo}
            onChange={(e) => setSelectedDvNo(Number(e.target.value))}
            className="px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
          >
            {distribuidores.map((d) => (
              <option key={d.noDist} value={d.noDist}>
                DV #{d.noDist} — {d.nombreDistribuidor}
              </option>
            ))}
          </select>
          <a
            href={`/rel?dv=${selectedDvNo}`}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Abrir /rel Público
          </a>
          <a
            href={`/rec?dv=${selectedDvNo}`}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Abrir /rec Público
          </a>
        </div>
      </div>

      {copiedUrl && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Enlace público copiado: <span className="font-mono">{copiedUrl}</span></span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Document Catalog */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-3 space-y-1.5">
          <p className="px-2 py-1 text-[10px] font-extrabold uppercase text-slate-400">Catálogo de Documentos Oficiales</p>
          {FORMATOS_OFICIALES.map((doc) => (
            <button
              key={doc.repId}
              type="button"
              onClick={() => setSelectedDoc(doc)}
              className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                selectedDoc.repId === doc.repId
                  ? 'bg-blue-50 border-blue-300 text-blue-900'
                  : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{doc.titulo}</span>
                <span className="text-[10px] font-mono font-bold text-slate-400">{doc.clave}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{doc.descripcion}</p>
            </button>
          ))}
        </div>

        {/* Live Printable Preview */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-black text-slate-900">{selectedDoc.titulo}</span>
            </div>
            <div className="flex gap-2">
              {selectedDoc.publicRoute && (
                <button
                  type="button"
                  onClick={() => handleCopyPublic(selectedDoc.publicRoute!)}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar Enlace Público
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir / Guardar PDF
              </button>
            </div>
          </div>

          <div className="p-6 bg-slate-100/60 flex-1">
            <div className="bg-white border border-slate-300 shadow-sm rounded-xl p-7 max-w-2xl mx-auto space-y-4 text-xs text-slate-800">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div>
                  <h2 className="text-base font-black text-slate-900">LANAHORA S.A.P.I. DE C.V. SOFOM E.N.R.</h2>
                  <p className="text-[11px] font-bold text-blue-700 uppercase">{selectedDoc.titulo}</p>
                </div>
                <div className="text-right font-mono text-[10px] text-slate-500">
                  <div>CLAVE: {selectedDoc.clave}</div>
                  <div>FECHA: {new Date().toLocaleDateString('es-MX')}</div>
                </div>
              </div>

              {dv && (
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px]">
                  <div><span className="text-slate-500 font-sans">Distribuidora:</span> <strong>#{dv.noDist} {dv.nombreDistribuidor}</strong></div>
                  <div><span className="text-slate-500 font-sans">Sucursal:</span> <strong>{dv.sucursal}</strong></div>
                  <div><span className="text-slate-500 font-sans">CURP:</span> <strong>{dv.curp}</strong></div>
                  <div><span className="text-slate-500 font-sans">Línea Autorizada:</span> <strong>{formatMoney(dv.creditoLimite)}</strong></div>
                  <div><span className="text-slate-500 font-sans">Saldo Actual:</span> <strong>{formatMoney(dv.saldoActual)}</strong></div>
                  <div><span className="text-slate-500 font-sans">Disponible:</span> <strong className="text-emerald-700">{formatMoney(dv.disponible)}</strong></div>
                </div>
              )}

              <p className="leading-relaxed text-slate-700">
                Por medio del presente documento institucional <strong>{selectedDoc.titulo}</strong>, expedido por
                LanAhora SOFOM E.N.R. en cumplimiento con las disposiciones de la CNBV, CONDUSEF y normativa interna de crédito,
                se hace constar la validez de los datos financieros, líneas vigentes, condiciones pactadas y derechos aplicables al corte quincenal oficial (días 8 y 23 de cada mes).
              </p>

              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-800">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Documento validado digitalmente en SystemCore_LH con sello electrónico y trazabilidad de auditoría.</span>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-10 text-center">
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-slate-900">{dv?.nombreDistribuidor || 'DISTRIBUIDORA'}</p>
                  <p className="text-[10px] text-slate-500">Firma de Conformidad</p>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-slate-900">LANAHORA SOFOM E.N.R.</p>
                  <p className="text-[10px] text-slate-500">Representación Autorizada</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
