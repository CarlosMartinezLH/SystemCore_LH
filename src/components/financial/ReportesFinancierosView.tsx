'use client';

import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  BarChart3,
  Wallet,
  Ticket,
  Award,
  ShieldAlert,
  Calendar,
  Search,
  Printer,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import ReportesView from '@/components/ReportesView';
import { formatMoney } from '@/lib/utils/formatters';

export type ReporteSuiteCategory = 'colocacion' | 'cobranza' | 'canjes' | 'bonos' | 'riesgo';

interface ReportDefinition {
  id: string;
  name: string;
  legacyPage: string;
  category: Exclude<ReporteSuiteCategory, 'colocacion'>;
  columns: { key: string; label: string; align?: 'left' | 'right' | 'center'; money?: boolean }[];
  rows: Record<string, string | number>[];
}

const FINANCIAL_REPORTS: ReportDefinition[] = [
  // === COBRANZA (11 reportes Financial) ===
  {
    id: 'avance_cobranza',
    name: 'Avance de Cobranza (Escala 13.5%–12%)',
    legacyPage: 'AvanceCobranza.aspx',
    category: 'cobranza',
    columns: [
      { key: 'coordinador', label: 'Coordinador' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'porCobrar', label: 'Por Cobrar', align: 'right', money: true },
      { key: 'recuperado', label: 'Recuperado', align: 'right', money: true },
      { key: 'pct', label: '% Avance', align: 'center' },
      { key: 'tier', label: 'Nivel Comisión', align: 'center' },
    ],
    rows: [
      { coordinador: 'MARÍA GUADALUPE AGUILERA', sucursal: 'SALTILLO', porCobrar: 485200, recuperado: 472100, pct: '97.3%', tier: '13.5%' },
      { coordinador: 'ALBERTO PONCE DURAN', sucursal: 'GÓMEZ PALACIO', porCobrar: 412900, recuperado: 394800, pct: '95.6%', tier: '13.0%' },
      { coordinador: 'ROBERTO HERNÁNDEZ', sucursal: 'MONCLOVA', porCobrar: 298400, recuperado: 277100, pct: '92.9%', tier: '12.0%' },
    ],
  },
  {
    id: 'cobranza_entre_fechas',
    name: 'Cobranza Entre Fechas (General y Legal)',
    legacyPage: 'cobranzaentrefechas.aspx / cobranzaEntreFechasLegal.aspx',
    category: 'cobranza',
    columns: [
      { key: 'fecha', label: 'Fecha' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'dv', label: 'Distribuidora' },
      { key: 'canal', label: 'Canal' },
      { key: 'tipo', label: 'Cartera', align: 'center' },
      { key: 'monto', label: 'Aplicado', align: 'right', money: true },
      { key: 'bonif', label: 'Bonificación', align: 'right', money: true },
    ],
    rows: [
      { fecha: '23/11/2026', sucursal: 'SALTILLO', dv: '#1002 BERTHA ALICIA TELLO', canal: 'STP SPEI', tipo: 'NORMAL', monto: 9795, bonif: 1629.83 },
      { fecha: '22/11/2026', sucursal: 'SALTILLO', dv: '#1012 OLGA ALICIA HERRERA', canal: 'BANORTE', tipo: 'NORMAL', monto: 14112, bonif: 2688 },
      { fecha: '21/11/2026', sucursal: 'MONCLOVA', dv: '#1044 MARCELA VÁZQUEZ', canal: 'CAJA LEGAL', tipo: 'LEGAL', monto: 8500, bonif: 0 },
    ],
  },
  {
    id: 'cobranza_corte_clasif',
    name: 'Cobranza por Corte y Clasificación (4 Vistas)',
    legacyPage: 'repCobranzaCorteClasificacion.aspx',
    category: 'cobranza',
    columns: [
      { key: 'corte', label: 'Corte' },
      { key: 'rango', label: 'Bucket Mora' },
      { key: 'dvs', label: 'DVs', align: 'center' },
      { key: 'cartera', label: 'Cartera Exigible', align: 'right', money: true },
      { key: 'cobrado', label: 'Recuperado', align: 'right', money: true },
      { key: 'pct', label: '% Recup.', align: 'center' },
    ],
    rows: [
      { corte: '23/11/2026', rango: '0 Días (Al Corriente)', dvs: 142, cartera: 1850400, cobrado: 1812900, pct: '98.0%' },
      { corte: '23/11/2026', rango: '1–15 Días Atraso', dvs: 19, cartera: 214000, cobrado: 158200, pct: '73.9%' },
      { corte: '23/11/2026', rango: '16–30 Días Atraso', dvs: 8, cartera: 94500, cobrado: 42100, pct: '44.6%' },
      { corte: '23/11/2026', rango: '+30 Días / Legal', dvs: 6, cartera: 168200, cobrado: 29800, pct: '17.7%' },
    ],
  },
  {
    id: 'caidas_cumplimiento',
    name: 'Caídas y Cumplimiento (Por DV y Coordinador)',
    legacyPage: 'repCaidasCumplimientoPorDV.aspx / Coord.aspx',
    category: 'cobranza',
    columns: [
      { key: 'dv', label: 'Distribuidora' },
      { key: 'coord', label: 'Coordinador' },
      { key: 'corteAnt', label: 'Corte Anterior', align: 'right', money: true },
      { key: 'corteAct', label: 'Corte Actual', align: 'right', money: true },
      { key: 'caida', label: 'Variación', align: 'right', money: true },
      { key: 'estatus', label: 'Semáforo', align: 'center' },
    ],
    rows: [
      { dv: '#1002 BERTHA ALICIA TELLO', coord: 'M. AGUILERA', corteAnt: 11200, corteAct: 11424, caida: 224, estatus: 'VERDE' },
      { dv: '#1003 LUCERO ESCAMILLA', coord: 'A. PONCE', corteAnt: 9800, corteAct: 8100, caida: -1700, estatus: 'AMARILLO' },
      { dv: '#1044 MARCELA VÁZQUEZ', coord: 'R. HERNÁNDEZ', corteAnt: 14500, corteAct: 4200, caida: -10300, estatus: 'ROJO' },
    ],
  },
  {
    id: 'semaforo_pagos',
    name: 'Semáforo de Pagos Distribuidoras & Liquidaciones',
    legacyPage: 'repDistribuidoresPagos.aspx / repLiquidacionesPorCorte.aspx',
    category: 'cobranza',
    columns: [
      { key: 'dv', label: 'Distribuidora' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'pagosPuntuales', label: 'Puntuales (6M)', align: 'center' },
      { key: 'atrasos', label: 'Atrasos (6M)', align: 'center' },
      { key: 'liqCorte', label: 'Liquidaciones Corte', align: 'right', money: true },
      { key: 'semaforo', label: 'Clasificación', align: 'center' },
    ],
    rows: [
      { dv: '#1002 BERTHA ALICIA TELLO', sucursal: 'SALTILLO', pagosPuntuales: 12, atrasos: 0, liqCorte: 24500, semaforo: 'AAA PUNTUAL' },
      { dv: '#1012 OLGA ALICIA HERRERA', sucursal: 'SALTILLO', pagosPuntuales: 11, atrasos: 1, liqCorte: 18200, semaforo: 'AA REGULAR' },
      { dv: '#1015 SANDRA GUTIÉRREZ', sucursal: 'TORREÓN', pagosPuntuales: 9, atrasos: 3, liqCorte: 6400, semaforo: 'B SEGUIMIENTO' },
    ],
  },
  {
    id: 'proyeccion_cobranza',
    name: 'Proyección de Cobranza y Flujo (Próximos 4 Cortes)',
    legacyPage: 'Proyeccion.aspx / repGobranzaGeneral.aspx',
    category: 'cobranza',
    columns: [
      { key: 'corte', label: 'Fecha Corte Proyectada' },
      { key: 'capital', label: 'Capital Proyectado', align: 'right', money: true },
      { key: 'interes', label: 'Interés + IVA', align: 'right', money: true },
      { key: 'seguro', label: 'Seguros', align: 'right', money: true },
      { key: 'bonifEst', label: 'Bonificación Est.', align: 'right', money: true },
      { key: 'flujoNeto', label: 'Flujo Neto Estimado', align: 'right', money: true },
    ],
    rows: [
      { corte: '08/12/2026', capital: 1120000, interes: 482000, seguro: 42100, bonifEst: -224500, flujoNeto: 1419600 },
      { corte: '23/12/2026', capital: 1185000, interes: 504200, seguro: 43800, bonifEst: -236000, flujoNeto: 1497000 },
      { corte: '08/01/2027', capital: 1094000, interes: 461000, seguro: 41200, bonifEst: -210800, flujoNeto: 1385400 },
      { corte: '23/01/2027', capital: 1052000, interes: 448500, seguro: 39900, bonifEst: -201400, flujoNeto: 1339000 },
    ],
  },

  // === CANJES, CANCELACIONES, CONCURSO Y MONEDERO ===
  {
    id: 'canjes_fechas',
    name: 'Canjes Entre Fechas v2 & Clientes Desembolsados',
    legacyPage: 'repCanjesEntreFechasV2.aspx / repClientesDesembolsadosEntreFechas.aspx',
    category: 'canjes',
    columns: [
      { key: 'fecha', label: 'Fecha Canje' },
      { key: 'folio', label: 'Folio Vale' },
      { key: 'dv', label: 'Distribuidora' },
      { key: 'cliente', label: 'Cliente Final' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'metodo', label: 'Desembolso' },
      { key: 'capital', label: 'Capital', align: 'right', money: true },
    ],
    rows: [
      { fecha: '23/11/2026', folio: 'VD-2026-88412', dv: '#1002 BERTHA TELLO', cliente: 'MARYLYN SILVA TORRES', sucursal: 'SALTILLO', metodo: 'STP SPEI', capital: 6000 },
      { fecha: '22/11/2026', folio: 'V-50488', dv: '#1003 LUCERO ESCAMILLA', cliente: 'ALEJANDRA GUILLÉN', sucursal: 'GÓMEZ PALACIO', metodo: 'STP SPEI', capital: 10000 },
      { fecha: '21/11/2026', folio: 'V-50480', dv: '#1012 OLGA HERRERA', cliente: 'ANDREA ALARCÓN', sucursal: 'SALTILLO', metodo: 'PAYNET', capital: 5000 },
    ],
  },
  {
    id: 'cancelaciones_fechas',
    name: 'Reporte de Cancelaciones Entre Fechas',
    legacyPage: 'repCancelacionesEntreFechas.aspx',
    category: 'canjes',
    columns: [
      { key: 'fecha', label: 'Fecha Cancelación' },
      { key: 'credito', label: 'Crédito / Vale' },
      { key: 'dv', label: 'Distribuidora' },
      { key: 'motivo', label: 'Motivo' },
      { key: 'usuario', label: 'Autorizó' },
      { key: 'monto', label: 'Capital Cancelado', align: 'right', money: true },
    ],
    rows: [
      { fecha: '20/11/2026', credito: 'CR-948101 / V-50421', dv: '#1015 SANDRA GUTIÉRREZ', motivo: 'CLABE rechazada por banco receptor', usuario: 'Sofía Villarreal', monto: 4500 },
      { fecha: '18/11/2026', credito: 'SOL-DIG-4312', dv: '#1003 LUCERO ESCAMILLA', motivo: 'Desistimiento del cliente antes de dispersión', usuario: 'Carlos Martínez', monto: 6000 },
    ],
  },
  {
    id: 'concurso_cierre_monedero',
    name: 'Concurso de Colocación, Cierre DVs y Puntos Monedero',
    legacyPage: 'repColocacionConcurso.aspx / repCierreDistribuidores.aspx / repPuntosMonedero.aspx',
    category: 'canjes',
    columns: [
      { key: 'pos', label: '#', align: 'center' },
      { key: 'dv', label: 'Distribuidora' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'colocacion', label: 'Colocación Periodo', align: 'right', money: true },
      { key: 'cumplimiento', label: '% Cierre', align: 'center' },
      { key: 'puntos', label: 'Lanapuntos Monedero', align: 'right' },
    ],
    rows: [
      { pos: 1, dv: '#1002 BERTHA ALICIA TELLO', sucursal: 'SALTILLO', colocacion: 148500, cumplimiento: '99.1%', puntos: '4,820 pts' },
      { pos: 2, dv: '#1012 OLGA ALICIA HERRERA', sucursal: 'SALTILLO', colocacion: 126400, cumplimiento: '97.4%', puntos: '3,910 pts' },
      { pos: 3, dv: '#1003 LUCERO ESCAMILLA', sucursal: 'GÓMEZ PALACIO', colocacion: 94200, cumplimiento: '95.2%', puntos: '2,650 pts' },
    ],
  },

  // === BONOS COORDINADORES Y PROMOTORES ===
  {
    id: 'bonos_coordinadores',
    name: 'Bonos Coordinadores, Regionales y Gerentes (+ Recibo Incentivos)',
    legacyPage: 'repBonosCoord.aspx / Regionales / Gerentes',
    category: 'bonos',
    columns: [
      { key: 'rol', label: 'Puesto' },
      { key: 'nombre', label: 'Colaborador' },
      { key: 'sucursal', label: 'Plaza / Región' },
      { key: 'colocacion', label: 'Colocación', align: 'right', money: true },
      { key: 'recup', label: '% Recup.', align: 'center' },
      { key: 'bonoBase', label: 'Bono Base', align: 'right', money: true },
      { key: 'bonoMeta', label: 'Bono Productividad', align: 'right', money: true },
      { key: 'totalBono', label: 'Total Incentivo', align: 'right', money: true },
    ],
    rows: [
      { rol: 'COORDINADOR', nombre: 'MARÍA GUADALUPE AGUILERA', sucursal: 'SALTILLO', colocacion: 842500, recup: '97.3%', bonoBase: 6500, bonoMeta: 4200, totalBono: 10700 },
      { rol: 'COORDINADOR', nombre: 'ALBERTO PONCE DURAN', sucursal: 'GÓMEZ PALACIO', colocacion: 715000, recup: '95.6%', bonoBase: 5800, bonoMeta: 3100, totalBono: 8900 },
      { rol: 'GERENTE SUC.', nombre: 'ANA LAURA GARZA', sucursal: 'SALTILLO', colocacion: 1692400, recup: '97.1%', bonoBase: 9200, bonoMeta: 5500, totalBono: 14700 },
      { rol: 'REGIONAL', nombre: 'ING. RICARDO VALDEZ', sucursal: 'ZONA COAHUILA-DGO', colocacion: 5819000, recup: '95.8%', bonoBase: 14500, bonoMeta: 8000, totalBono: 22500 },
    ],
  },
  {
    id: 'bonos_promotores',
    name: 'Bonos Promotores (Base, Promotores, Líderes y Auxiliares)',
    legacyPage: 'repBonosProm.aspx / Base / Lideres / Auxiliares',
    category: 'bonos',
    columns: [
      { key: 'nivel', label: 'Categoría Promotor' },
      { key: 'nombre', label: 'Promotor' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'dvsActivas', label: 'DVs Nuevas Activadas', align: 'center' },
      { key: 'primerCanje', label: 'Colocación 1er Corte', align: 'right', money: true },
      { key: 'totalBono', label: 'Bono a Pagar', align: 'right', money: true },
    ],
    rows: [
      { nivel: 'LÍDER PROMOTOR', nombre: 'ALEJANDRO DOMÍNGUEZ', sucursal: 'GÓMEZ PALACIO', dvsActivas: 7, primerCanje: 168000, totalBono: 7850 },
      { nivel: 'PROMOTOR', nombre: 'LAURA TREVIÑO', sucursal: 'TORREÓN', dvsActivas: 5, primerCanje: 112000, totalBono: 5200 },
      { nivel: 'PROMOTOR BASE', nombre: 'MIGUEL ÁNGEL RÍOS', sucursal: 'SALTILLO', dvsActivas: 4, primerCanje: 88000, totalBono: 3900 },
      { nivel: 'AUXILIAR', nombre: 'DANIELA MORENO', sucursal: 'SALTILLO', dvsActivas: 3, primerCanje: 62000, totalBono: 2450 },
    ],
  },

  // === RIESGO, RESERVAS, VENCIDOS Y ASEGURADORA ===
  {
    id: 'reserva_mensual',
    name: 'Reporte de Reserva Preventiva Mensual (CNBV)',
    legacyPage: 'repReserva.aspx',
    category: 'riesgo',
    columns: [
      { key: 'tramo', label: 'Tramo de Mora' },
      { key: 'creditos', label: 'Créditos', align: 'center' },
      { key: 'saldoTotal', label: 'Saldo Expuesto', align: 'right', money: true },
      { key: 'porcReserva', label: '% Reserva CNBV', align: 'center' },
      { key: 'montoReserva', label: 'Reserva Constituida', align: 'right', money: true },
    ],
    rows: [
      { tramo: '0 Días (Vigente)', creditos: 1842, saldoTotal: 14250000, porcReserva: '0.5%', montoReserva: 71250 },
      { tramo: '1–30 Días', creditos: 148, saldoTotal: 985000, porcReserva: '10.0%', montoReserva: 98500 },
      { tramo: '31–60 Días', creditos: 44, saldoTotal: 342000, porcReserva: '45.0%', montoReserva: 153900 },
      { tramo: '61–90 Días', creditos: 21, saldoTotal: 198000, porcReserva: '75.0%', montoReserva: 148500 },
      { tramo: '+90 Días (Cartera Vencida)', creditos: 38, saldoTotal: 412000, porcReserva: '100.0%', montoReserva: 412000 },
    ],
  },
  {
    id: 'saldos_vencidos',
    name: 'Saldos Vencidos (Total, Capital, Interés/IVA/Seguro)',
    legacyPage: 'repSaldosVencidos.aspx / Capital / IntIvaSeg',
    category: 'riesgo',
    columns: [
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'capitalVenc', label: 'Capital Vencido', align: 'right', money: true },
      { key: 'interesVenc', label: 'Interés Vencido', align: 'right', money: true },
      { key: 'ivaVenc', label: 'IVA Vencido', align: 'right', money: true },
      { key: 'seguroVenc', label: 'Seguro Vencido', align: 'right', money: true },
      { key: 'totalVenc', label: 'Total Vencido', align: 'right', money: true },
    ],
    rows: [
      { sucursal: 'SALTILLO', capitalVenc: 142800, interesVenc: 51200, ivaVenc: 8192, seguroVenc: 4820, totalVenc: 207012 },
      { sucursal: 'TORREÓN', capitalVenc: 118400, interesVenc: 44900, ivaVenc: 7184, seguroVenc: 3910, totalVenc: 174394 },
      { sucursal: 'GÓMEZ PALACIO', capitalVenc: 89200, interesVenc: 32100, ivaVenc: 5136, seguroVenc: 2940, totalVenc: 129376 },
      { sucursal: 'MONCLOVA', capitalVenc: 164500, interesVenc: 62800, ivaVenc: 10048, seguroVenc: 5400, totalVenc: 242748 },
    ],
  },
  {
    id: 'vencimientos_dv',
    name: 'Vencimientos por DV por Fecha & Padrón Aseguradora',
    legacyPage: 'repVencimientosPorDvPorFecha.aspx / repAseguradora.aspx',
    category: 'riesgo',
    columns: [
      { key: 'tipo', label: 'Padrón' },
      { key: 'nombre', label: 'Asegurado / DV' },
      { key: 'curp', label: 'CURP' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'sumaAsegurada', label: 'Suma Asegurada / Venc.', align: 'right', money: true },
      { key: 'prima', label: 'Prima Quincenal', align: 'right', money: true },
    ],
    rows: [
      { tipo: 'DISTRIBUIDORA', nombre: 'BERTHA ALICIA TELLO LARA', curp: 'TELB740212MCLRR01', sucursal: 'SALTILLO', sumaAsegurada: 240000, prima: 90 },
      { tipo: 'DISTRIBUIDORA', nombre: 'OLGA ALICIA HERRERA ARÉVALO', curp: 'HEAO781105MCLRR02', sucursal: 'SALTILLO', sumaAsegurada: 180000, prima: 90 },
      { tipo: 'CLIENTE FINAL', nombre: 'ESPERANZA BUSTAMANTE FLORES', curp: 'BUFE790822MCLRR01', sucursal: 'SALTILLO', sumaAsegurada: 8000, prima: 24 },
      { tipo: 'CLIENTE FINAL', nombre: 'JOSÉ CARLOS MARTÍNEZ MAYORGA', curp: 'MAMJ850311HCLRR04', sucursal: 'SALTILLO', sumaAsegurada: 10000, prima: 28 },
    ],
  },
];

export default function ReportesFinancierosView({ initialCategory = 'colocacion' }: { initialCategory?: ReporteSuiteCategory }) {
  const [category, setCategory] = useState<ReporteSuiteCategory>(initialCategory);
  const [fechaInicio, setFechaInicio] = useState('2026-11-01');
  const [fechaFin, setFechaFin] = useState('2026-11-23');
  const [search, setSearch] = useState('');

  const categoryReports = useMemo(
    () => FINANCIAL_REPORTS.filter((r) => r.category === category),
    [category]
  );

  const [selectedReportId, setSelectedReportId] = useState<string>(
    FINANCIAL_REPORTS.find((r) => r.category === initialCategory)?.id || FINANCIAL_REPORTS[0].id
  );

  const activeReport = useMemo(() => {
    const inCat = categoryReports.find((r) => r.id === selectedReportId);
    return inCat || categoryReports[0] || FINANCIAL_REPORTS[0];
  }, [categoryReports, selectedReportId]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return activeReport.rows;
    const q = search.toLowerCase();
    return activeReport.rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(q))
    );
  }, [activeReport, search]);

  const handleExportReport = () => {
    const ws = XLSX.utils.json_to_sheet(filteredRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, activeReport.id.slice(0, 30));
    XLSX.writeFile(wb, `LanAhora_${activeReport.id}_${fechaInicio}_${fechaFin}.xlsx`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Category Switcher Bar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold gap-0.5">
          {[
            { id: 'colocacion', label: 'Colocación por DV', icon: BarChart3 },
            { id: 'cobranza', label: 'Cobranza y Proyección (11)', icon: Wallet },
            { id: 'canjes', label: 'Canjes, Cancelaciones y Monedero', icon: Ticket },
            { id: 'bonos', label: 'Bonos Coord. y Promotores', icon: Award },
            { id: 'riesgo', label: 'Reservas, Vencidos y Aseguradora', icon: ShieldAlert },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  const next = c.id as ReporteSuiteCategory;
                  setCategory(next);
                  const first = FINANCIAL_REPORTS.find((r) => r.category === next);
                  if (first) setSelectedReportId(first.id);
                }}
                className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer ${
                  category === c.id ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render existing Colocacion report natively if selected */}
      {category === 'colocacion' ? (
        <ReportesView />
      ) : (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Report Selector Pills & Filters */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {categoryReports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setSelectedReportId(rep.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    activeReport.id === rep.id
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {rep.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} className="bg-transparent font-mono text-xs" />
                  <span className="text-slate-400">a</span>
                  <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className="bg-transparent font-mono text-xs" />
                </div>
                <div className="relative w-60">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filtrar filas..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-400 hidden xl:inline">
                  Ref: {activeReport.legacyPage}
                </span>
                {category === 'bonos' && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Recibo Incentivos
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportReport}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Exportar Excel (.xlsx)
                </button>
              </div>
            </div>
          </div>

          {/* Dynamic Report Data Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">{activeReport.name}</h2>
              <span className="text-[11px] font-mono text-slate-500">{filteredRows.length} registros</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-100/95 text-[10px] font-extrabold uppercase text-slate-600">
                  <tr>
                    {activeReport.columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-3.5 py-2.5 ${
                          col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      {activeReport.columns.map((col) => {
                        const val = row[col.key];
                        return (
                          <td
                            key={col.key}
                            className={`px-3.5 py-2.5 ${
                              col.align === 'right'
                                ? 'text-right font-mono font-bold text-slate-900'
                                : col.align === 'center'
                                ? 'text-center font-mono font-bold'
                                : 'text-left font-medium text-slate-800'
                            }`}
                          >
                            {col.money && typeof val === 'number' ? formatMoney(val) : String(val ?? '')}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
