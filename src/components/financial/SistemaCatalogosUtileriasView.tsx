'use client';

import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  KeyRound,
  Wrench,
  CheckCircle2,
  XCircle,
  Download,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Printer,
} from 'lucide-react';
import {
  INITIAL_CONDICIONES_PRODUCTO,
  INITIAL_POLITICAS_EDAD,
  INITIAL_EMPRESAS_POS,
  INITIAL_CUENTAS_BANCARIAS,
  INITIAL_PARAMETROS_SISTEMA,
  INITIAL_CODIGOS_AUTORIZACION,
  INITIAL_ACCESOS_AUDITORIA,
  INITIAL_SOLICITUDES_DIGITALES,
} from '@/lib/data/financialData';
import {
  ParametroSistema,
  CodigoAutorizacionSistema,
  CondicionProducto,
  PoliticaEdad,
  EmpresaPos,
} from '@/types/financial';
import { formatMoney } from '@/lib/utils/formatters';

interface Props {
  initialSection?: 'catalogos' | 'parametros' | 'utilerias';
}

function downloadTxt(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SistemaCatalogosUtileriasView({ initialSection = 'catalogos' }: Props) {
  const [section, setSection] = useState<'catalogos' | 'parametros' | 'utilerias'>(initialSection);
  const [catTab, setCatTab] = useState<'productos' | 'edades' | 'tiie' | 'pos' | 'cuentas'>('productos');
  const [paramSubTab, setParamSubTab] = useState<'parametros' | 'codigos' | 'accesos'>('parametros');

  const [condiciones, setCondiciones] = useState<CondicionProducto[]>(INITIAL_CONDICIONES_PRODUCTO);
  const [edades] = useState<PoliticaEdad[]>(INITIAL_POLITICAS_EDAD);
  const [empresasPos, setEmpresasPos] = useState<EmpresaPos[]>(INITIAL_EMPRESAS_POS);
  const [tiieValor, setTiieValor] = useState('10.25');
  const [parametros, setParametros] = useState<ParametroSistema[]>(INITIAL_PARAMETROS_SISTEMA);

  useEffect(() => {
    fetch('/api/financial/data?module=parametros', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.parametros) && json.parametros.length > 0) {
          setParametros(json.parametros);
        }
      })
      .catch(() => {});
  }, []);
  const [codigos, setCodigos] = useState<CodigoAutorizacionSistema[]>(INITIAL_CODIGOS_AUTORIZACION);
  const [dvTicketQuery, setDvTicketQuery] = useState('1002');
  const [canjesEnTransito, setCanjesEnTransito] = useState(
    INITIAL_SOLICITUDES_DIGITALES.filter((s) => s.estatus === 'EN_TRANSITO' || s.estatus === 'PENDIENTE_DOCS')
  );
  const [toast, setToast] = useState<string | null>(null);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  const handleGenerarArchivoBuroMensual = () => {
    const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const content = [
      `INTF11LANAHORA_SOFOM_ENR_${fecha}_001`,
      `PN04TELLO0006ALICIA0206BERTHA0408197402120513TELB740212KL1`,
      `TL041002010202MX0301I0402CL06062400002206059812`,
      `TR000001000059812`,
    ].join('\r\n');
    downloadTxt(`BURO_CREDITO_MENSUAL_LANAHORA_${fecha}.txt`, content);
    notify('Archivo mensual de reporte a Buró de Crédito (.txt) generado y descargado (ReporteBuro).');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
            {section === 'catalogos' ? (
              <FolderKanban className="w-5 h-5" />
            ) : section === 'parametros' ? (
              <KeyRound className="w-5 h-5" />
            ) : (
              <Wrench className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Administración del Sistema · Paridad Financial
            </p>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">
              {section === 'catalogos'
                ? 'Catálogos Maestros (Productos, Edades, TIIE, Cuentas y POS)'
                : section === 'parametros'
                ? 'Parámetros Globales, Códigos de Autorización y Auditoría de Accesos'
                : 'Utilerías Admin, Cancelar Canjes en Tránsito y Reporte Buró .txt'}
            </h1>
          </div>
        </div>

        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          {[
            { id: 'catalogos', label: 'Catálogos Maestros' },
            { id: 'parametros', label: 'Parámetros y Códigos' },
            { id: 'utilerias', label: 'Utilerías y Tickets' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id as typeof section)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                section === s.id ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.label}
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

      {/* SECTION 1: CATÁLOGOS MAESTROS */}
      {section === 'catalogos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'productos', label: 'Condiciones de Producto' },
              { id: 'edades', label: 'Políticas de Edad' },
              { id: 'tiie', label: 'TIIE y Tipos Documento' },
              { id: 'cuentas', label: 'Cuentas Bancarias y Accesos' },
              { id: 'pos', label: 'Empresas POS y Listado IPs' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCatTab(t.id as typeof catTab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  catTab === t.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {catTab === 'productos' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Producto / Clasificación</th>
                    <th className="px-3 py-2.5 text-center">Plazos (Q)</th>
                    <th className="px-3 py-2.5 text-right">Tasa Q (%)</th>
                    <th className="px-3 py-2.5 text-right">Seguro Q</th>
                    <th className="px-3 py-2.5 text-right">Rango Monto</th>
                    <th className="px-3 py-2.5 text-center">Nivel Mín.</th>
                    <th className="px-3 py-2.5 text-center">Activo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {condiciones.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-900">{c.producto}</div>
                        <div className="text-[10px] text-slate-500">{c.clasificacion}</div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono">{c.plazoMin}–{c.plazoMax}Q</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-blue-700">{c.tasaQuincenalPorc}%</td>
                      <td className="px-3 py-2.5 text-right font-mono">{formatMoney(c.seguroQuincenal)}</td>
                      <td className="px-3 py-2.5 text-right font-mono">{formatMoney(c.montoMin)} – {formatMoney(c.montoMax)}</td>
                      <td className="px-3 py-2.5 text-center font-bold">{c.nivelMinimo}</td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setCondiciones((prev) => prev.map((x) => (x.id === c.id ? { ...x, activo: !x.activo } : x)));
                            notify(`Producto ${c.producto} actualizado.`);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${c.activo ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'}`}
                        >
                          {c.activo ? 'ACTIVO' : 'INACTIVO'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {catTab === 'edades' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Perfil Crediticio</th>
                    <th className="px-4 py-2.5 text-center">Edad Mínima</th>
                    <th className="px-4 py-2.5 text-center">Edad Máxima</th>
                    <th className="px-4 py-2.5 text-center">Requiere Aval Desde</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {edades.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-sans font-bold text-slate-900">{e.perfil}</td>
                      <td className="px-4 py-2.5 text-center">{e.edadMinima} años</td>
                      <td className="px-4 py-2.5 text-center">{e.edadMaxima} años</td>
                      <td className="px-4 py-2.5 text-center">{e.requiereAvalDesdeEdad >= 99 ? 'N/A' : `${e.requiereAvalDesdeEdad} años`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {catTab === 'tiie' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <h3 className="text-sm font-black text-slate-900">Valor TIIE 28 Días Banxico (valorTIIE)</h3>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={tiieValor}
                    onChange={(e) => setTiieValor(e.target.value)}
                    className="w-32 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-black text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => notify(`Tasa TIIE actualizada a ${tiieValor}% en caché global.`)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Guardar TIIE
                  </button>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2">
                <h3 className="text-sm font-black text-slate-900">Catálogo de Tipos de Documento (25 Obligatorios)</h3>
                <p className="text-slate-600">INE Anverso/Reverso, Comprobante Domicilio, CURP RENAPO, Constancia SAT, Pagaré DV, Carta Prestanombres, Entrevista Ocular, Buró de Crédito, Selfie Biométrica y Estado de Cuenta CLABE.</p>
              </div>
            </div>
          )}

          {catTab === 'cuentas' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Clave / Banco</th>
                    <th className="px-3 py-2.5 text-left">Alias</th>
                    <th className="px-3 py-2.5 text-left">CLABE / Cuenta</th>
                    <th className="px-3 py-2.5 text-center">Tipo</th>
                    <th className="px-3 py-2.5 text-right">Saldo Actual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_CUENTAS_BANCARIAS.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-700">{c.clave} · {c.banco}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-800">{c.alias}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-600">{c.clabe}</td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-bold">{c.tipo}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold">{formatMoney(c.saldoActual)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {catTab === 'pos' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Clave POS</th>
                    <th className="px-3 py-2.5 text-left">Razón Social / Sucursal</th>
                    <th className="px-3 py-2.5 text-left">IP Whitelist (listadoIps)</th>
                    <th className="px-3 py-2.5 text-center">Usuarios POS</th>
                    <th className="px-3 py-2.5 text-center">Estatus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {empresasPos.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono font-bold text-slate-900">{p.clave}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-800">{p.razonSocial}</div>
                        <div className="text-[10px] text-slate-500">{p.sucursal}</div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-blue-700 font-bold">{p.ipAutorizada}</td>
                      <td className="px-3 py-2.5 text-center font-mono">{p.usuariosActivos}</td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEmpresasPos((prev) =>
                              prev.map((x) => (x.id === p.id ? { ...x, estatus: x.estatus === 'ACTIVA' ? 'SUSPENDIDA' : 'ACTIVA' } : x))
                            );
                            notify(`POS ${p.clave} actualizado.`);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${p.estatus === 'ACTIVA' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}
                        >
                          {p.estatus}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: PARÁMETROS, CÓDIGOS Y AUDITORÍA */}
      {section === 'parametros' && (
        <div className="space-y-4">
          <div className="flex gap-1.5">
            {[
              { id: 'parametros', label: 'Parámetros Globales (Parametros)' },
              { id: 'codigos', label: 'Códigos de Autorización (repCodigosSistema)' },
              { id: 'accesos', label: 'Auditoría de Accesos (repAccesosAlSistema)' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setParamSubTab(t.id as typeof paramSubTab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  paramSubTab === t.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {paramSubTab === 'parametros' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Clave / Categoría</th>
                    <th className="px-3 py-2.5 text-left">Descripción</th>
                    <th className="px-3 py-2.5 text-left">Valor Actual</th>
                    <th className="px-3 py-2.5 text-left">Último Cambio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parametros.map((p) => (
                    <tr key={p.clave} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono">
                        <div className="font-bold text-slate-900">{p.clave}</div>
                        <div className="text-[10px] text-blue-600">{p.categoria}</div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{p.descripcion}</td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          disabled={!p.editable}
                          value={p.valor}
                          onChange={(e) =>
                            setParametros((prev) =>
                              prev.map((x) => (x.clave === p.clave ? { ...x, valor: e.target.value } : x))
                            )
                          }
                          className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-xs disabled:opacity-60"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-slate-500">{p.ultimaModificacion} · {p.modificadoPor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {paramSubTab === 'codigos' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Código / Tipo</th>
                    <th className="px-3 py-2.5 text-left">Distribuidora</th>
                    <th className="px-3 py-2.5 text-left">Motivo</th>
                    <th className="px-3 py-2.5 text-center">Estatus</th>
                    <th className="px-3 py-2.5 text-right">Resolución</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {codigos.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono">
                        <div className="font-black text-blue-700">{c.codigo}</div>
                        <div className="text-[10px] text-slate-500">{c.tipo}</div>
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-800">#{c.noDist} {c.distribuidorNombre}</td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-sm">{c.motivo}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${c.estatus === 'APROBADO' || c.estatus === 'USADO' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : c.estatus === 'RECHAZADO' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                          {c.estatus}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-1">
                        {c.estatus === 'PENDIENTE' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setCodigos((prev) => prev.map((x) => (x.id === c.id ? { ...x, estatus: 'APROBADO', resueltoPor: 'Admin Core' } : x)));
                                notify(`Código ${c.codigo} APROBADO.`);
                              }}
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                            >
                              Aprobar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCodigos((prev) => prev.map((x) => (x.id === c.id ? { ...x, estatus: 'RECHAZADO', resueltoPor: 'Admin Core' } : x)));
                                notify(`Código ${c.codigo} RECHAZADO.`);
                              }}
                              className="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer"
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
          )}

          {paramSubTab === 'accesos' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Fecha / Hora</th>
                    <th className="px-3 py-2.5 text-left">Usuario / Perfil</th>
                    <th className="px-3 py-2.5 text-left">IP / Ubicación</th>
                    <th className="px-3 py-2.5 text-center">MFA</th>
                    <th className="px-3 py-2.5 text-center">Resultado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_ACCESOS_AUDITORIA.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono text-slate-600">{a.fechaHora}</td>
                      <td className="px-3 py-2">
                        <div className="font-bold text-slate-900">{a.nombreCompleto} ({a.usuario})</div>
                        <div className="text-[10px] text-slate-500">{a.perfil} · {a.sucursal}</div>
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-700">{a.ip} · {a.ubicacion}</td>
                      <td className="px-3 py-2 text-center font-mono text-[10px] font-bold">{a.mfaUsado}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${a.resultado === 'EXITOSO' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                          {a.resultado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: UTILERÍAS ADMIN & SOLUCIÓN DE TICKETS */}
      {section === 'utilerias' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {/* Solución de Tickets: Cancelar Canjes en Tránsito */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-amber-600">SolucionTickets.aspx</p>
                <h3 className="text-sm font-black text-slate-900">Cancelar Canjes Digitales en Tránsito</h3>
              </div>
              <AlertTriangle className="w-5 h-5 text-amber-500" />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={dvTicketQuery}
                onChange={(e) => setDvTicketQuery(e.target.value)}
                placeholder="No. Distribuidor (ej. 1002)"
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  const matched = canjesEnTransito.filter((c) => String(c.noDist) === dvTicketQuery.trim());
                  setCanjesEnTransito((prev) => prev.filter((c) => String(c.noDist) !== dvTicketQuery.trim()));
                  notify(
                    matched.length > 0
                      ? `${matched.length} canje(s) en tránsito cancelados para DV #${dvTicketQuery}. Línea liberada.`
                      : `No hay canjes atorados en tránsito para DV #${dvTicketQuery}.`
                  );
                }}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Liberar Canjes DV
              </button>
            </div>
            <div className="space-y-1.5">
              {canjesEnTransito.length === 0 ? (
                <p className="text-emerald-700 font-semibold">✓ Sin canjes atorados en tránsito actualmente.</p>
              ) : (
                canjesEnTransito.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-slate-900">{c.folioDigital}</span> · DV #{c.noDist} · {c.clienteNombre}
                    </div>
                    <span className="font-mono font-bold text-blue-700">{formatMoney(c.monto)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Utilerías Admin: Buró Mensual, Caché e Impresión Masiva */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase text-blue-600">Utilerias.aspx / UtileriasAdmin.aspx / recargacache</p>
              <h3 className="text-sm font-black text-slate-900">Herramientas de Mantenimiento y Reporteo Oficial</h3>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleGenerarArchivoBuroMensual}
                className="w-full p-3 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 flex items-center justify-between font-bold text-blue-800 cursor-pointer"
              >
                <span>Generar Reporte Mensual Buró de Crédito (.txt INTF)</span>
                <Download className="w-4 h-4" />
              </button>
              <a
                href="/rel?dv=1002"
                target="_blank"
                rel="noreferrer"
                className="w-full p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between font-bold text-slate-800"
              >
                <span>Impresión Masiva de Relaciones del Corte Actual</span>
                <Printer className="w-4 h-4 text-slate-500" />
              </a>
              <a
                href="/rec?dv=1002"
                target="_blank"
                rel="noreferrer"
                className="w-full p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between font-bold text-slate-800"
              >
                <span>Impresión Masiva de Recibos de Cliente Final</span>
                <Printer className="w-4 h-4 text-slate-500" />
              </a>
              <button
                type="button"
                onClick={() => notify('Caché global de parámetros del sistema recargado correctamente (recargacache).')}
                className="w-full p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center justify-between font-bold text-emerald-800 cursor-pointer"
              >
                <span>Recargar Caché Global de Parámetros y Reglas</span>
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <div className="pt-1 text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Todas las ejecuciones quedan auditadas por usuario y timestamp.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
