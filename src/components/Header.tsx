'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { UserSession, UserRole, isModuleAllowedForRole } from '@/types/auth';
import {
  LayoutDashboard,
  Users,
  Building,
  ChevronDown,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  FolderKanban,
  Award,
  Building2,
  UserCheck,
  CreditCard,
  SlidersHorizontal,
  Target,
  KeyRound,
  Wrench,
  Send,
  Wallet,
  BarChart3,
  PieChart,
  ShieldAlert,
  Smartphone,
  Download,
  FileSpreadsheet,
  Headphones,
  Landmark,
  Receipt,
  ClipboardCheck,
  Calculator,
  Ticket,
  BookOpen,
  FileText,
  Bell,
  ShoppingBag,
  Layers,
  Briefcase,
  MessageSquare,
  Printer,
  Settings,
  Link2,
  Scale,
  UserCog,
  FileCheck2,
  Coins,
  ArrowLeftRight,
  Banknote,
} from 'lucide-react';

export type ActiveAppModule =
  | 'crm'
  | 'core_dashboard'
  | 'mesa_credito'
  | 'personas'
  | 'cambio_datos'
  | 'distribuidores'
  | 'valeras'
  | 'comunicaciones'
  | 'vale_digital'
  | 'simulador'
  | 'creditos_individuales'
  | 'solicitudes_digitales'
  | 'bandeja_dispersiones'
  | 'buro_credito'
  | 'matriz_pagos'
  | 'cartera'
  | 'notas_contrato'
  | 'metas_colocacion'
  | 'coordinadores'
  | 'sucursales'
  | 'usuarios'
  | 'gestoria'
  | 'reportes'
  | 'formatos_oficiales'
  | 'contabilidad'
  | 'preven'
  | 'fondeo'
  | 'pld'
  | 'rh'
  | 'dispersion'
  | 'bancos_caja'
  | 'bancos_movimientos'
  | 'corte_caja'
  | 'conciliacion_bancos'
  | 'integraciones'
  | 'configuracion'
  | 'catalogos_maestros'
  | 'parametros_sistema'
  | 'utilerias_admin'
  | 'lanatienda'
  | 'notificaciones'
  | 'lanapp'
  | 'asesores'
  | 'reglas'
  | 'catalogos'
  | 'soporte';

interface HeaderProps {
  currentUser: UserSession;
  activeModule: ActiveAppModule;
  onModuleChange: (mod: ActiveAppModule, subTab?: string) => void;
  onLogout: () => void;
  onOpenNewLead?: () => void;
  onToggleMobile?: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

interface DropdownItem {
  label: string;
  mod: ActiveAppModule;
  subTab?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface DropdownGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeModules: ActiveAppModule[];
  widthClass?: string;
  items: DropdownItem[];
}

const ROLE_PREVIEW_LABELS: { role: UserRole; label: string }[] = [
  { role: 'ADMINISTRADOR', label: 'Administrador (Todo Ola 1)' },
  { role: 'MESA_CREDITO', label: 'Mesa de Crédito' },
  { role: 'GERENTE_SUCURSAL', label: 'Gerente de Sucursal' },
  { role: 'COORDINADOR_NEGOCIOS', label: 'Coordinador de Negocios' },
  { role: 'COORDINADOR_COMERCIAL', label: 'Coordinador Comercial' },
  { role: 'ASESOR_CAMPO', label: 'Asesor en Campo' },
];

const DROPDOWN_GROUPS: DropdownGroup[] = [
  {
    id: 'personas_dvs',
    label: 'Personas & DVs',
    icon: Users,
    activeModules: ['personas', 'cambio_datos', 'distribuidores', 'valeras'],
    widthClass: 'w-60',
    items: [
      { label: 'Padrón de Personas', mod: 'personas', icon: Users },
      { label: 'Bandeja Cambio de Datos', mod: 'cambio_datos', icon: UserCog },
      { label: 'Padrón de Distribuidores', mod: 'distribuidores', icon: Award },
      { label: 'Inventario de Valeras', mod: 'valeras', icon: Ticket },
    ],
  },
  {
    id: 'creditos_mesa',
    label: 'Créditos & Mesa',
    icon: CreditCard,
    activeModules: [
      'vale_digital',
      'simulador',
      'creditos_individuales',
      'solicitudes_digitales',
      'bandeja_dispersiones',
      'mesa_credito',
      'buro_credito',
      'matriz_pagos',
    ],
    widthClass: 'w-64',
    items: [
      { label: 'Vale Digital (Canje)', mod: 'vale_digital', icon: Ticket },
      { label: 'Simulador de Crédito', mod: 'simulador', icon: Calculator },
      { label: 'Cartera por Crédito Individual', mod: 'creditos_individuales', icon: FileText },
      { label: 'Solicitudes Digitales', mod: 'solicitudes_digitales', icon: Smartphone },
      { label: 'Bandeja de Dispersiones STP', mod: 'bandeja_dispersiones', icon: Send },
      { label: 'Mesa de Crédito y Dictamen', mod: 'mesa_credito', icon: ClipboardCheck },
      { label: 'Bandeja de Buró de Crédito', mod: 'buro_credito', icon: FileCheck2 },
      { label: 'Matriz de Pagos', mod: 'matriz_pagos', icon: Layers },
    ],
  },
  {
    id: 'cartera',
    label: 'Cartera',
    icon: Wallet,
    activeModules: ['cartera', 'notas_contrato', 'gestoria', 'metas_colocacion'],
    widthClass: 'w-56',
    items: [
      { label: 'Global Cartera', mod: 'cartera', subTab: 'global', icon: BarChart3 },
      { label: 'Totales de Cartera', mod: 'cartera', subTab: 'totales', icon: PieChart },
      { label: 'Cartera Legal', mod: 'cartera', subTab: 'legal', icon: ShieldAlert },
      { label: 'Notas de Contrato', mod: 'notas_contrato', icon: BookOpen },
      { label: 'Bitácora de Gestoría', mod: 'gestoria', icon: Headphones },
      { label: 'Metas de Colocación', mod: 'metas_colocacion', icon: Target },
    ],
  },
  {
    id: 'bancos',
    label: 'Bancos & Caja',
    icon: Landmark,
    activeModules: ['dispersion', 'bancos_caja', 'bancos_movimientos', 'corte_caja', 'conciliacion_bancos'],
    widthClass: 'w-64',
    items: [
      { label: 'Dispersión STP SPEI & Inbound', mod: 'dispersion', icon: Send },
      { label: 'Caja: Pagos de Distribuidor', mod: 'bancos_caja', icon: Banknote },
      { label: 'Movimientos de Cuenta y Gastos', mod: 'bancos_movimientos', icon: ArrowLeftRight },
      { label: 'Corte de Caja por Denominaciones', mod: 'corte_caja', icon: Coins },
      { label: 'Conciliación Multibanco y Lotes', mod: 'conciliacion_bancos', icon: Landmark },
    ],
  },
  {
    id: 'reportes',
    label: 'Reportes & Finanzas',
    icon: FileSpreadsheet,
    activeModules: ['reportes', 'formatos_oficiales', 'contabilidad', 'preven', 'fondeo', 'lanatienda'],
    widthClass: 'w-64',
    items: [
      { label: 'Colocación por Distribuidor', mod: 'reportes', subTab: 'colocacion', icon: BarChart3 },
      { label: 'Reportes de Cobranza', mod: 'reportes', subTab: 'cobranza', icon: Wallet },
      { label: 'Canjes, Cancelaciones y Monedero', mod: 'reportes', subTab: 'canjes', icon: Ticket },
      { label: 'Bonos Coordinadores y Promotores', mod: 'reportes', subTab: 'bonos', icon: Award },
      { label: 'Reservas, Vencidos y Aseguradora', mod: 'reportes', subTab: 'riesgo', icon: ShieldAlert },
      { label: 'Aseguradora Prevén (Base Auto)', mod: 'preven', icon: ShieldCheck, badge: 'MP07' },
      { label: 'Fondeo e Inversionistas (Syscap)', mod: 'fondeo', icon: Landmark, badge: 'A5' },
      { label: 'Reportes Contables (Sin Pólizas)', mod: 'contabilidad', icon: Receipt },
      { label: 'LanaTienda Admin', mod: 'lanatienda', icon: ShoppingBag },
      { label: 'Formatos Oficiales', mod: 'formatos_oficiales', icon: Printer },
    ],
  },
  {
    id: 'sistema',
    label: 'Sistema',
    icon: Settings,
    activeModules: [
      'sucursales',
      'usuarios',
      'coordinadores',
      'reglas',
      'parametros_sistema',
      'utilerias_admin',
      'configuracion',
      'soporte',
      'lanapp',
      'asesores',
    ],
    widthClass: 'w-60',
    items: [
      { label: 'Sucursales', mod: 'sucursales', icon: Building2 },
      { label: 'Usuarios y Matriz RBAC', mod: 'usuarios', icon: Users },
      { label: 'Coordinadores y Accesos', mod: 'coordinadores', icon: UserCheck },
      { label: 'Reglas de Negocio', mod: 'reglas', icon: SlidersHorizontal },
      { label: 'Parámetros y Auditoría', mod: 'parametros_sistema', icon: KeyRound },
      { label: 'Utilerías y Buró .txt', mod: 'utilerias_admin', icon: Wrench },
      { label: 'Configuración Institucional', mod: 'configuracion', icon: Settings },
      { label: 'Soporte y Mesa de Ayuda', mod: 'soporte', icon: Headphones },
      { label: 'Vista LanApp (DV)', mod: 'lanapp', icon: Smartphone },
      { label: 'App Asesores en Campo', mod: 'asesores', icon: Smartphone },
    ],
  },
];

export default function Header({
  currentUser,
  activeModule,
  onModuleChange,
  onLogout,
  onToggleMobile,
}: HeaderProps) {
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDevEnv, setIsDevEnv] = useState(false);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hostname.startsWith('dev.')) {
      setIsDevEnv(true);
    }
  }, []);

  const effectiveRole: UserRole =
    currentUser.role === 'ADMINISTRADOR' && previewRole ? previewRole : currentUser.role;

  const visibleGroups = useMemo(() => {
    return DROPDOWN_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => isModuleAllowedForRole(effectiveRole, item.mod)),
    })).filter((group) => group.items.length > 0);
  }, [effectiveRole]);

  const canSeeCrm = isModuleAllowedForRole(effectiveRole, 'crm');

  const navContainerRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
      if (navContainerRef.current && !navContainerRef.current.contains(event.target as Node)) {
        setOpenDropdownId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectModule = (mod: ActiveAppModule, subTab?: string) => {
    onModuleChange(mod, subTab);
    setOpenDropdownId(null);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-t-[3px] border-t-[#0065b0] border-b border-[#7a4602]/15 shadow-xs select-none transition-all">
      {isDevEnv && (
        <div className="bg-[#fec62c] text-[#7a4602] text-[10px] font-black uppercase tracking-widest text-center py-0.5 px-3 border-b border-[#7a4602]/20">
          Ambiente de Desarrollo (Privado) · Base de datos aislada (lanahora_core_dev)
        </div>
      )}
      <div className="w-full px-3 sm:px-4 lg:px-5 py-2 flex items-center justify-between gap-2">
        {/* Left: Brand Logo (respetando Área de Reserva p. 05) */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            onClick={() => handleSelectModule('core_dashboard')}
            className="flex items-center px-1 py-0.5 cursor-pointer transition hover:opacity-90"
            title="Ir a Inicio"
          >
            <img
              src="/lanahora-logo.png"
              alt="Financiera LanAhora"
              className="h-8 max-h-8 w-auto object-contain"
            />
          </div>
          <div className="h-5 w-px bg-[#7a4602]/20 hidden xl:block" />
        </div>

        {/* Center: Domain-Grouped Horizontal Menu (Desktop) */}
        <nav ref={navContainerRef} className="hidden lg:flex items-center gap-1 py-0.5 flex-wrap">
          {/* Inicio */}
          <button
            type="button"
            onClick={() => handleSelectModule('core_dashboard')}
            className={`px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 font-bold transition active:scale-95 cursor-pointer ${
              activeModule === 'core_dashboard'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <LayoutDashboard
              className={`w-3.5 h-3.5 ${activeModule === 'core_dashboard' ? 'text-white' : 'text-slate-500'}`}
            />
            <span>Inicio</span>
          </button>

          {/* CRM (solo roles con acceso a Originación) */}
          {canSeeCrm && (
            <button
              type="button"
              onClick={() => handleSelectModule('crm')}
              className={`px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 font-bold transition active:scale-95 cursor-pointer ${
                activeModule === 'crm'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FolderKanban
                className={`w-3.5 h-3.5 ${activeModule === 'crm' ? 'text-white' : 'text-slate-500'}`}
              />
              <span>Originación</span>
            </button>
          )}

          {/* Domain Dropdowns filtrados estrictamente por Rol (MP12) */}
          {visibleGroups.map((group) => {
            const Icon = group.icon;
            const isActive = group.activeModules.includes(activeModule);
            const isOpen = openDropdownId === group.id;

            return (
              <div key={group.id} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdownId(isOpen ? null : group.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 font-bold transition active:scale-95 cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : isOpen
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    } ${isActive ? 'text-white' : 'text-slate-400'}`}
                  />
                </button>

                {isOpen && (
                  <div
                    className={`absolute ${
                      group.id === 'sistema' || group.id === 'reportes' ? 'right-0' : 'left-0'
                    } mt-1 ${
                      group.widthClass || 'w-60'
                    } bg-white text-slate-800 border border-slate-200/90 rounded-xl shadow-lg p-1.5 z-50 animate-in fade-in-50 zoom-in-95 duration-100 max-h-[75vh] overflow-y-auto`}
                  >
                    <div className="space-y-0.5 text-xs">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const itemSelected = activeModule === item.mod && !item.subTab;
                        return (
                          <button
                            key={`${item.mod}-${item.subTab || item.label}`}
                            type="button"
                            onClick={() => handleSelectModule(item.mod, item.subTab)}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-2.5 transition cursor-pointer ${
                              itemSelected
                                ? 'bg-blue-50 text-blue-700 font-bold'
                                : 'text-slate-700 hover:text-blue-600 hover:bg-blue-50/70'
                            }`}
                          >
                            <ItemIcon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                itemSelected ? 'text-blue-600' : 'text-slate-400'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Controls: Role Preview Badge, User Profile & Mobile Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {previewRole && (
            <button
              type="button"
              onClick={() => {
                setPreviewRole(null);
                handleSelectModule('core_dashboard');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-400 text-[#7a4602] text-[10px] font-black cursor-pointer hover:bg-amber-100 transition"
              title="Clic para volver a vista completa de Administrador"
            >
              <span>Vista: {ROLE_PREVIEW_LABELS.find((r) => r.role === previewRole)?.label}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {/* User Profile Avatar Pill */}
          <div className="relative" ref={userDropdownRef}>
            <button
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 transition cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                {currentUser.avatarInitials || 'LH'}
              </div>
              <div className="hidden xl:flex flex-col text-left leading-none min-w-0">
                <span className="text-xs font-bold text-slate-800 truncate max-w-[120px]">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-slate-400 font-medium capitalize mt-0.5">
                  {currentUser.role.toLowerCase()}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white text-slate-800 border border-slate-200 rounded-2xl shadow-xl p-2 z-50 animate-in fade-in">
                <div className="px-3 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900">{currentUser.name}</p>
                  <p className="text-[11px] text-slate-500">{currentUser.email}</p>
                  <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {currentUser.roleLabel || 'Administrador'}
                  </span>
                </div>

                <div className="py-1 text-xs text-slate-600">
                  <div className="px-3 py-1.5 text-[11px] flex items-center gap-2">
                    <Building className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">Sucursal: {currentUser.branch || 'Matriz'}</span>
                  </div>
                  <div className="px-3 py-1.5 text-[11px] flex items-center gap-2 text-emerald-700 bg-emerald-50/60 mx-1.5 rounded-lg border border-emerald-100">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="font-semibold truncate">
                      {currentUser.mfaMethod === 'WEBAUTHN_PASSKEY'
                        ? '2FA: Windows Hello'
                        : 'Sesión Segura (14 días)'}
                    </span>
                  </div>
                </div>

                {currentUser.role === 'ADMINISTRADOR' && (
                  <div className="py-1.5 border-t border-slate-100 px-2">
                    <label className="block px-1 text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                      Vista limpia por Rol (Preview)
                    </label>
                    <select
                      value={effectiveRole}
                      onChange={(e) => {
                        const next = e.target.value as UserRole;
                        setPreviewRole(next === 'ADMINISTRADOR' ? null : next);
                        handleSelectModule('core_dashboard');
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
                    >
                      {ROLE_PREVIEW_LABELS.map((r) => (
                        <option key={r.role} value={r.role}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="py-1.5 border-t border-slate-100">
                  <div className="px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Apps Móviles (2 APKs)</span>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1 rounded font-bold">Android</span>
                  </div>
                  <a
                    href="/dist/apk/lanapp-distribuidoras.apk"
                    download="lanapp-distribuidoras.apk"
                    className="w-full text-left px-3 py-1.5 rounded-lg text-slate-700 hover:bg-blue-50/70 hover:text-blue-700 text-xs font-semibold flex items-center justify-between transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                      <span>1. LanApp (Distribuidora)</span>
                    </span>
                    <Download className="w-3 h-3 text-slate-400" />
                  </a>
                  <a
                    href="/dist/apk/lh-asesores.apk"
                    download="lh-asesores.apk"
                    className="w-full text-left px-3 py-1.5 rounded-lg text-slate-700 hover:bg-amber-50/70 hover:text-amber-800 text-xs font-semibold flex items-center justify-between transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Smartphone className="w-3.5 h-3.5 text-amber-600" />
                      <span>2. LH Asesores / Oficina Virtual</span>
                    </span>
                    <Download className="w-3 h-3 text-slate-400" />
                  </a>
                </div>

                <div className="pt-1 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onLogout();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile/Tablet Hamburger Toggle Button */}
          <button
            onClick={() => {
              setMobileMenuOpen(!mobileMenuOpen);
              if (onToggleMobile) onToggleMobile();
            }}
            className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Abrir menú"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile/Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-slate-50 px-4 py-3 space-y-3 max-h-[80vh] overflow-y-auto animate-in fade-in">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => handleSelectModule('core_dashboard')}
              className={`p-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                activeModule === 'core_dashboard'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Inicio</span>
            </button>
            {canSeeCrm && (
              <button
                onClick={() => handleSelectModule('crm')}
                className={`p-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                  activeModule === 'crm'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                <FolderKanban className="w-4 h-4 shrink-0" />
                <span>Originación</span>
              </button>
            )}
          </div>

          {visibleGroups.map((group) => (
            <div key={group.id} className="pt-2 border-t border-slate-200">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block px-1 mb-1.5">
                {group.label}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {group.items.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={`${item.mod}-${item.subTab || item.label}`}
                      onClick={() => handleSelectModule(item.mod, item.subTab)}
                      className="w-full p-2 rounded-xl text-xs font-semibold flex items-center gap-2 text-slate-700 bg-white border border-slate-200 hover:bg-blue-50 hover:text-blue-700 cursor-pointer text-left"
                    >
                      <ItemIcon className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
