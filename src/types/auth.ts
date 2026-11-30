export type UserRole = 
  | 'ASESOR_CAMPO'
  | 'COORDINADOR_COMERCIAL'
  | 'MESA_CREDITO'
  | 'COORDINADOR_NEGOCIOS'
  | 'GERENTE_SUCURSAL'
  | 'ADMINISTRADOR';

export interface ActionPermissions {
  canApproveLoans: boolean;
  canDisperseSPEI: boolean;
  canEditRules: boolean;
  canManageUsers: boolean;
  canViewPayroll: boolean;
  canExportData: boolean;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  username?: string;
  password?: string;
  role: UserRole;
  roleLabel: string;
  branch: string; // ej. Corporativo (Todas), Saltillo Centro, Torreón Centro, Monclova Foránea
  branchScope: 'ALL' | 'BRANCH'; // 'ALL' = administrativo (ve todo); 'BRANCH' = solo su sucursal
  avatarInitials: string;
  allowedModules?: string[];
  permissions?: ActionPermissions;
  // Security & MFA Metadata
  mfaEnabled?: boolean;
  mfaMethod?: 'TOTP' | 'WEBAUTHN_PASSKEY' | 'TRUSTED_DEVICE' | 'EMAIL_OTP';
  totpSecret?: string;
  lastLoginAt?: string;
  lastLoginIp?: string;
  lastLoginDevice?: string;
  isNewDevice?: boolean;
}

export interface SecurityAuditRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  timestamp: string;
  ip: string;
  device: string;
  method: 'CREDENTIALS_TOTP' | 'WEBAUTHN_PASSKEY' | 'TRUSTED_DEVICE' | 'BACKUP_CODE';
  status: 'SUCCESS' | 'FAILED_PASSWORD' | 'FAILED_2FA' | 'BLOCKED_BRUTEFORCE';
  details?: string;
}

export const ALL_SYSTEM_MODULES: { id: string; name: string; category: string; description: string }[] = [
  { id: 'core_dashboard', name: 'Inicio & Monitor Operativo', category: 'Operaciones & Cartera', description: 'KPIs ejecutivos, buscador rápido y actividad en vivo' },
  { id: 'crm', name: 'Originación & CRM (10 Pasos)', category: 'Operaciones & Cartera', description: 'Prospectos, OCR INE, Buró, NOM-151 y alta automática' },
  { id: 'mesa_credito', name: 'Mesa de Crédito & Dictamen', category: 'Operaciones & Cartera', description: 'Dictamen de solicitudes, Buró BC Score y motivos de rechazo' },
  { id: 'dispersion', name: 'Tesorería, Bancos & STP', category: 'Operaciones & Cartera', description: 'Dispersión STP SPEI, caja y conciliación bancaria' },
  { id: 'lanatienda', name: 'LanaTienda Admin', category: 'Operaciones & Cartera', description: 'Catálogo, pedidos y financiamiento a 16 quincenas' },
  { id: 'distribuidores', name: 'Padrón Distribuidoras (DV)', category: 'Cobranza & Distribución', description: 'Líneas de crédito, valeras, niveles y bonificaciones' },
  { id: 'personas', name: 'Personas & Clientes KYC', category: 'Cobranza & Distribución', description: 'Expedientes, CURP RENAPO, INE y buró interno' },
  { id: 'gestoria', name: 'Cartera & Gestoría', category: 'Cobranza & Distribución', description: 'Cartera vigente/vencida/legal, notas y cobranza' },
  { id: 'reportes', name: 'Reportes Operativos', category: 'Reportes & Finanzas', description: 'Colocación, cobranza, canjes, bonos y riesgo' },
  { id: 'contabilidad', name: 'Reportes Contables (Ola 1)', category: 'Reportes & Finanzas', description: 'Devengamientos y reportes financieros exportables (sin pólizas)' },
  { id: 'preven', name: 'Aseguradora Prevén', category: 'Reportes & Finanzas', description: 'Base automática de asegurados y conciliación mensual de pólizas' },
  { id: 'fondeo', name: 'Fondeo e Inversionistas (Syscap)', category: 'Reportes & Finanzas', description: 'Inversionistas, pagarés, rendimientos y renovaciones integradas' },
  { id: 'reglas', name: 'Reglas de Negocio', category: 'Gobernanza & Sistema', description: 'Escalas de bonificación, plazos y parámetros operativos' },
  { id: 'configuracion', name: 'Sistema, Sucursales & Usuarios', category: 'Gobernanza & Sistema', description: 'Usuarios, roles RBAC, sucursales y utilerías' },
];

/**
 * Matriz estricta de visibilidad por Rol — Criterio MP12 + Decisiones Dirección Ola 1 (A5)
 * - RH/Nómina fuera de Ola 1 (se queda en BUK)
 * - PLD completo diferido a Etapa 2
 * - Contabilidad: solo reportes exportables (sin generador de pólizas)
 */
export const ROLE_ALLOWED_NAV_MODULES: Record<UserRole, string[]> = {
  ADMINISTRADOR: [
    'core_dashboard', 'crm',
    'personas', 'cambio_datos', 'distribuidores', 'valeras',
    'vale_digital', 'simulador', 'creditos_individuales', 'solicitudes_digitales', 'bandeja_dispersiones', 'mesa_credito', 'buro_credito', 'matriz_pagos',
    'cartera', 'notas_contrato', 'gestoria', 'metas_colocacion',
    'dispersion', 'bancos_caja', 'bancos_movimientos', 'corte_caja', 'conciliacion_bancos',
    'reportes', 'formatos_oficiales', 'contabilidad', 'preven', 'fondeo', 'lanatienda',
    'sucursales', 'usuarios', 'coordinadores', 'reglas', 'parametros_sistema', 'utilerias_admin', 'configuracion', 'soporte', 'lanapp', 'asesores',
  ],
  MESA_CREDITO: [
    'core_dashboard', 'crm',
    'personas', 'cambio_datos', 'distribuidores',
    'mesa_credito', 'buro_credito', 'solicitudes_digitales', 'creditos_individuales', 'simulador',
    'reportes', 'reglas', 'soporte',
  ],
  GERENTE_SUCURSAL: [
    'core_dashboard', 'crm',
    'personas', 'cambio_datos', 'distribuidores', 'valeras',
    'vale_digital', 'simulador', 'creditos_individuales', 'mesa_credito',
    'cartera', 'notas_contrato', 'gestoria', 'metas_colocacion',
    'bancos_caja', 'corte_caja',
    'reportes', 'formatos_oficiales', 'preven', 'lanatienda', 'soporte', 'lanapp',
  ],
  COORDINADOR_NEGOCIOS: [
    'core_dashboard',
    'personas', 'distribuidores', 'valeras',
    'vale_digital', 'simulador', 'creditos_individuales',
    'cartera', 'notas_contrato', 'gestoria', 'metas_colocacion',
    'reportes', 'lanatienda', 'soporte', 'lanapp',
  ],
  COORDINADOR_COMERCIAL: [
    'core_dashboard', 'crm',
    'personas', 'distribuidores',
    'simulador', 'metas_colocacion',
    'reportes', 'soporte', 'asesores',
  ],
  ASESOR_CAMPO: [
    'core_dashboard', 'crm',
    'personas', 'simulador',
    'soporte', 'asesores',
  ],
};

export const OLA1_DISABLED_MODULES = new Set<string>(['rh', 'pld']);

export function isModuleAllowedForRole(role: UserRole, mod: string): boolean {
  if (OLA1_DISABLED_MODULES.has(mod)) return false;
  const list = ROLE_ALLOWED_NAV_MODULES[role] || ROLE_ALLOWED_NAV_MODULES.ASESOR_CAMPO;
  return list.includes(mod);
}

export const DEFAULT_ROLE_PERMISSIONS: Record<
  UserRole,
  { allowedModules: string[]; permissions: ActionPermissions }
> = {
  ADMINISTRADOR: {
    allowedModules: [
      'core_dashboard',
      'crm',
      'mesa_credito',
      'dispersion',
      'lanatienda',
      'distribuidores',
      'personas',
      'gestoria',
      'reportes',
      'contabilidad',
      'reglas',
      'configuracion',
    ],
    permissions: {
      canApproveLoans: true,
      canDisperseSPEI: true,
      canEditRules: true,
      canManageUsers: true,
      canViewPayroll: false,
      canExportData: true,
    },
  },
  MESA_CREDITO: {
    allowedModules: ['core_dashboard', 'crm', 'mesa_credito', 'distribuidores', 'personas', 'reportes', 'reglas'],
    permissions: {
      canApproveLoans: true,
      canDisperseSPEI: false,
      canEditRules: false,
      canManageUsers: false,
      canViewPayroll: false,
      canExportData: true,
    },
  },
  GERENTE_SUCURSAL: {
    allowedModules: [
      'core_dashboard',
      'crm',
      'mesa_credito',
      'distribuidores',
      'personas',
      'gestoria',
      'reportes',
      'lanatienda',
    ],
    permissions: {
      canApproveLoans: false,
      canDisperseSPEI: false,
      canEditRules: false,
      canManageUsers: false,
      canViewPayroll: false,
      canExportData: true,
    },
  },
  COORDINADOR_COMERCIAL: {
    allowedModules: ['core_dashboard', 'crm', 'distribuidores', 'personas', 'reportes'],
    permissions: {
      canApproveLoans: false,
      canDisperseSPEI: false,
      canEditRules: false,
      canManageUsers: false,
      canViewPayroll: false,
      canExportData: true,
    },
  },
  COORDINADOR_NEGOCIOS: {
    allowedModules: ['core_dashboard', 'distribuidores', 'personas', 'gestoria', 'reportes', 'lanatienda'],
    permissions: {
      canApproveLoans: false,
      canDisperseSPEI: false,
      canEditRules: false,
      canManageUsers: false,
      canViewPayroll: false,
      canExportData: true,
    },
  },
  ASESOR_CAMPO: {
    allowedModules: ['core_dashboard', 'crm', 'personas'],
    permissions: {
      canApproveLoans: false,
      canDisperseSPEI: false,
      canEditRules: false,
      canManageUsers: false,
      canViewPayroll: false,
      canExportData: false,
    },
  },
};

export const INSTITUTIONAL_USERS: UserSession[] = [
  // --- 1. PERFIL ADMINISTRATIVO (Acceso Global a Todas las Sucursales) ---
  {
    id: 'usr-admin',
    name: 'JOSE CARLOS MARTINEZ MAYORGA',
    email: 'carlos_martinez@lanahora.com',
    username: 'cmartinez_mayorga',
    password: 'lanahora2026',
    role: 'ADMINISTRADOR',
    roleLabel: 'Dirección General / Administrador',
    branch: 'Corporativo (Todas las Sucursales)',
    branchScope: 'ALL',
    avatarInitials: 'JC',
    mfaEnabled: true,
    totpSecret: 'JBSWY3DPEHPK3PXP',
    allowedModules: DEFAULT_ROLE_PERMISSIONS.ADMINISTRADOR.allowedModules,
    permissions: DEFAULT_ROLE_PERMISSIONS.ADMINISTRADOR.permissions,
  },
  {
    id: 'usr-admin-gen',
    name: 'ADMINISTRADOR GENERAL CORE',
    email: 'admin@lanahora.com',
    username: 'admin',
    password: 'lanahora2026',
    role: 'ADMINISTRADOR',
    roleLabel: 'Administración Corporativa',
    branch: 'Corporativo (Todas las Sucursales)',
    branchScope: 'ALL',
    avatarInitials: 'AD',
    mfaEnabled: true,
    totpSecret: 'JBSWY3DPEHPK3PXP',
    allowedModules: DEFAULT_ROLE_PERMISSIONS.ADMINISTRADOR.allowedModules,
    permissions: DEFAULT_ROLE_PERMISSIONS.ADMINISTRADOR.permissions,
  },
  {
    id: 'usr-mesa',
    name: 'LORENA DE LA TORRE',
    email: 'mesa_credito@lanahora.com',
    username: 'lorena_mesa',
    password: 'credito2026',
    role: 'MESA_CREDITO',
    roleLabel: 'Mesa de Crédito & Riesgos (Nacional)',
    branch: 'Corporativo (Todas las Sucursales)',
    branchScope: 'ALL',
    avatarInitials: 'LT',
    mfaEnabled: true,
    totpSecret: 'JBSWY3DPEHPK3PXP',
    allowedModules: DEFAULT_ROLE_PERMISSIONS.MESA_CREDITO.allowedModules,
    permissions: DEFAULT_ROLE_PERMISSIONS.MESA_CREDITO.permissions,
  },

  // --- 2. PERFIL DE ZONA (Restringido Únicamente a su Zona) ---
  {
    id: 'usr-zona-a',
    name: 'CINDY KARIME LOPEZ GARCIA',
    email: 'zona_a@lanahora.com',
    password: 'zonaa2026',
    role: 'GERENTE_SUCURSAL',
    roleLabel: 'Gerencia Zona A',
    branch: 'Zona A',
    branchScope: 'BRANCH',
    avatarInitials: 'CK',
    allowedModules: DEFAULT_ROLE_PERMISSIONS.GERENTE_SUCURSAL.allowedModules,
    permissions: DEFAULT_ROLE_PERMISSIONS.GERENTE_SUCURSAL.permissions,
  },
  {
    id: 'usr-zona-b',
    name: 'ESAU ESPINOZA HERNANDEZ',
    email: 'zona_b@lanahora.com',
    password: 'zonab2026',
    role: 'GERENTE_SUCURSAL',
    roleLabel: 'Gerencia Zona B',
    branch: 'Zona B',
    branchScope: 'BRANCH',
    avatarInitials: 'EE',
    allowedModules: DEFAULT_ROLE_PERMISSIONS.GERENTE_SUCURSAL.allowedModules,
    permissions: DEFAULT_ROLE_PERMISSIONS.GERENTE_SUCURSAL.permissions,
  },
  {
    id: 'usr-zona-c',
    name: 'ROBERTO TREVIÑO VALDEZ',
    email: 'zona_c@lanahora.com',
    password: 'zonac2026',
    role: 'GERENTE_SUCURSAL',
    roleLabel: 'Gerencia Zona C',
    branch: 'Zona C',
    branchScope: 'BRANCH',
    avatarInitials: 'RT',
    allowedModules: DEFAULT_ROLE_PERMISSIONS.GERENTE_SUCURSAL.allowedModules,
    permissions: DEFAULT_ROLE_PERMISSIONS.GERENTE_SUCURSAL.permissions,
  },
];

// Compatibility export
export const DEMO_USERS: Record<string, UserSession> = {
  admin: INSTITUTIONAL_USERS[0],
  asesor: INSTITUTIONAL_USERS[3],
  coordinador: INSTITUTIONAL_USERS[4],
  mesa: INSTITUTIONAL_USERS[2],
};

