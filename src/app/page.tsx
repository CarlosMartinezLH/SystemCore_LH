'use client';

import React, { useState, useEffect } from 'react';
import Header, { ActiveAppModule } from '@/components/Header';
import LoginView from '@/components/LoginView';
import MobileAdvisorApp from '@/components/MobileAdvisorApp';
import KanbanBoard from '@/components/KanbanBoard';
import TableView from '@/components/TableView';
import LeadDetailView from '@/components/LeadDetailView';
import NewLeadModal from '@/components/NewLeadModal';
import CoreDashboard from '@/components/CoreDashboard';
import PersonasView from '@/components/PersonasView';
import CoordinadoresView from '@/components/CoordinadoresView';
import SucursalesView from '@/components/SucursalesView';
import CatalogosView, { CatalogoTab } from '@/components/CatalogosView';
import UsuariosView from '@/components/UsuariosView';
import GlobalCarteraView from '@/components/GlobalCarteraView';
import TotalesCarteraView from '@/components/TotalesCarteraView';
import GlobalCarteraLegalView from '@/components/GlobalCarteraLegalView';
import DistribuidoresView from '@/components/DistribuidoresView';
import RHView from '@/components/RHView';
import DispersionView from '@/components/DispersionView';
import IntegracionesView from '@/components/IntegracionesView';
import ConfiguracionView from '@/components/ConfiguracionView';
import NotificationManagerView from '@/components/NotificationManagerView';
import LanAppView from '@/components/LanAppView';
import SoporteTicketsView from '@/components/SoporteTicketsView';
import FloatingSupportWidget from '@/components/FloatingSupportWidget';
import BusinessRulesView from '@/components/BusinessRulesView';
import MesaCreditoView from '@/components/MesaCreditoView';
import GestoriaView from '@/components/GestoriaView';
import ValeDigitalCanjeView from '@/components/financial/ValeDigitalCanjeView';
import CreditosIndividualesView from '@/components/financial/CreditosIndividualesView';
import BandejaOperacionesView from '@/components/financial/BandejaOperacionesView';
import ValerasCambioDatosView from '@/components/financial/ValerasCambioDatosView';
import BancosTesoreriaView from '@/components/financial/BancosTesoreriaView';
import ReportesFinancierosView, { ReporteSuiteCategory } from '@/components/financial/ReportesFinancierosView';
import FormatosOficialesView from '@/components/financial/FormatosOficialesView';
import { ContabilidadAvanzadaView, PldCumplimientoExtView } from '@/components/financial/ContabilidadPldExtView';
import AseguradoraPrevenView from '@/components/financial/AseguradoraPrevenView';
import FondeoInversionistasView from '@/components/financial/FondeoInversionistasView';
import ComunicacionesEncuestasView from '@/components/financial/ComunicacionesEncuestasView';
import SistemaCatalogosUtileriasView from '@/components/financial/SistemaCatalogosUtileriasView';
import LanaTiendaExtView from '@/components/financial/LanaTiendaExtView';
import InactivityTimeoutModal from '@/components/InactivityTimeoutModal';
import PerfilDistribuidorModal from '@/components/modals/PerfilDistribuidorModal';
import { UserSession } from '@/types/auth';
import { DistribuidorCore } from '@/types/core';
import { Prospect, StageId, OriginType } from '@/types/crm';
import { INITIAL_PROSPECTS, STAGES, createDefaultDocuments } from '@/lib/data/initialData';
import { CoreSyncProvider, useCoreSync } from '@/context/CoreSyncContext';

const STORAGE_KEY = 'lanahora_crm_prospects_v4';
const AUTH_KEY = 'lanahora_user_session_v2';

export default function Home() {
  return (
    <CoreSyncProvider>
      <SystemCoreApp />
    </CoreSyncProvider>
  );
}

function SystemCoreApp() {
  const {
    prospects,
    updateProspect,
    addProspect,
    registrarProspectoEnPersonas,
    pasarProspectoACore,
    distribuidores,
    personas,
  } = useCoreSync();

  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [activeModule, setActiveModule] = useState<ActiveAppModule>('core_dashboard');
  const [catalogosActiveTab, setCatalogosActiveTab] = useState<CatalogoTab>('usuarios');
  const [carteraSubModule, setCarteraSubModule] = useState<'global' | 'totales' | 'legal'>('global');
  const [carteraSubTab, setCarteraSubTab] = useState<'TODA' | 'VIGENTE' | 'ATRASO' | 'LEGAL' | 'LIQUIDADA'>('TODA');
  const [reporteCategory, setReporteCategory] = useState<ReporteSuiteCategory>('colocacion');
  const [selectedProspectId, setSelectedProspectId] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [quickAddStage, setQuickAddStage] = useState<StageId>('contacto');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [selectedDvForModal, setSelectedDvForModal] = useState<DistribuidorCore | null>(null);
  const [selectedSucursal, setSelectedSucursal] = useState<string>('GÓMEZ PALACIO');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 5000);
  };

  const handlePasarACore = async (prospectId: string) => {
    const res = await pasarProspectoACore(prospectId);
    showToast(res.message);
  };

  const handleVerPerfilDv = (noDist: number) => {
    const existing = distribuidores.find((d) => d.noDist === noDist);
    if (existing) {
      setSelectedDvForModal(existing);
      return;
    }
    const p = prospects.find((pr) => pr.coreDistribuidorId === noDist);
    const dvObj: DistribuidorCore = {
      noDist,
      nombreDistribuidor: p ? `${p.firstName} ${p.lastName}`.toUpperCase() : 'DISTRIBUIDORA LANAHORA',
      sucursal: p?.city?.toUpperCase() || 'GÓMEZ PALACIO',
      zona: 'ZONA NORTE',
      subzona: 'LAGUNA',
      coordinador: p?.salesTeam || 'MARIA GUADALUPE AGUILERA',
      promotor: p?.advisorName || 'SIN PROMOTOR',
      genero: 'FEMENINO',
      estatus: 'ACTIVO',
      nivel: 'BRONCE',
      personaId: p?.corePersonaId || 14080,
      curp: p?.curp || 'MACE750312MCO',
      telefono: p?.phone || '8711002030',
      creditoLimite: p?.creditLines?.valelana || 150000,
      saldoActual: 0,
      disponible: p?.creditLines?.valelana || 150000,
      lineaPersonal: p?.creditLines?.personal || 15000,
      disponiblePersonal: p?.creditLines?.personal || 15000,
      lineaLanaTienda: p?.creditLines?.lanatienda || 20000,
      disponibleLanaTienda: p?.creditLines?.lanatienda || 20000,
      tieneLanaApp: true,
      fechaAlta: new Date().toLocaleDateString('es-MX'),
      usuarioValida: 'Mesa de Crédito / CRM',
      fechaValidacion: new Date().toLocaleDateString('es-MX') + ' 10:00:00',
      direccion: p ? `${p.street} ${p.extNumber}, ${p.neighborhood}, ${p.city}` : 'AVENIDA HIDALGO 120, CENTRO, GOMEZ PALACIO',
      perfil: p?.assignedProfile || 'D-AAA',
      valesActivos: 0,
    };
    setSelectedDvForModal(dvObj);
  };

  // Load from localStorage on client mount
  useEffect(() => {
    try {
      const savedAuth = localStorage.getItem(AUTH_KEY);
      if (savedAuth) {
        const user = JSON.parse(savedAuth);
        setCurrentUser(user);
      }
    } catch (e) {
      console.error('Error loading session:', e);
    }
  }, []);

  // Login handler
  const handleLoginSuccess = (user: UserSession) => {
    setCurrentUser(user);
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Error saving session:', e);
    }
    setActiveModule('core_dashboard');
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch (e) {
      console.error('Error clearing session:', e);
    }
  };

  // Create new lead from Desktop modal
  const handleCreateLead = (leadData: {
    opportunityName: string;
    firstName: string;
    lastName: string;
    phone: string;
    origin: OriginType;
    stage: StageId;
  }) => {
    const newLead: Prospect = {
      id: `lead-${Date.now()}`,
      opportunityName: leadData.opportunityName,
      stage: leadData.stage,
      daysInStage: 0,
      priorityStars: 1,
      firstName: leadData.firstName,
      lastName: leadData.lastName,
      email: '',
      phone: leadData.phone,
      curp: '',
      rfc: '',
      advisorName: currentUser?.name || 'Alejandro Domínguez',
      advisorEmail: currentUser?.email || 'alejandro_dominguez@lanahora.com',
      salesTeam: selectedSucursal === 'TODAS' ? 'Ventas Gómez Palacio' : `Ventas ${selectedSucursal}`,
      company: 'Lanahora',
      distributorType: 'DV',
      experienceType: '',
      origin: leadData.origin,
      financialCurpStatus: 'NO_EVALUADO',
      street: '',
      extNumber: '',
      zipCode: '',
      neighborhood: '',
      municipality: selectedSucursal === 'GÓMEZ PALACIO' ? 'GOMEZ PALACIO' : selectedSucursal,
      city: selectedSucursal === 'TODAS' ? 'Gómez Palacio' : selectedSucursal === 'TORREÓN' ? 'Torreón' : selectedSucursal === 'SALTILLO' ? 'Saltillo' : selectedSucursal === 'MONCLOVA' ? 'Monclova' : selectedSucursal === 'RAMOS ARIZPE' ? 'Ramos Arizpe' : 'Gómez Palacio',
      state: selectedSucursal === 'GÓMEZ PALACIO' ? 'Durango' : 'Coahuila',
      bureauResult: 'NO_CONSULTADO',
      smsSent: false,
      smsAuthorized: false,
      assignedProfile: 'SIN_ASIGNAR',
      hasSpouse: false,
      hasGuarantor: false,
      hasAdditionalProperty: false,
      hasPepFamily: false,
      references: [],
      creditLines: { valelana: 0, lanatienda: 0, personal: 0 },
      documents: createDefaultDocuments(),
      messages: [
        {
          id: `msg-${Date.now()}`,
          author: currentUser?.name || 'Sistema',
          authorEmail: currentUser?.email || 'admin@lanahora.com',
          type: 'sistema',
          content: `Lead creado en etapa ${leadData.stage}`,
          createdAt: new Date().toLocaleString('es-MX'),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    addProspect(newLead);
    if (leadData.stage !== 'contacto' && leadData.stage !== 'perdido') {
      registrarProspectoEnPersonas(newLead.id, leadData.stage).then((res) => {
        if (res?.message) showToast(res.message);
      });
    }
    setSelectedProspectId(newLead.id);
    setActiveModule('crm');
  };

  // Add new lead directly from Mobile App
  const handleAddMobileLead = (newProspect: Prospect) => {
    addProspect(newProspect);
  };

  // Update lead
  const handleUpdateProspect = (updatedProspect: Prospect) => {
    updateProspect(updatedProspect);
  };

  // Move prospect across Kanban stages via Drag and Drop
  const handleMoveStage = async (prospectId: string, newStage: StageId) => {
    const target = prospects.find((p) => p.id === prospectId);
    if (!target || target.stage === newStage) return;

    // Si se pasa a activación, dar de alta automáticamente en Core (Personas y Distribuidores)
    if (newStage === 'activacion') {
      const res = await pasarProspectoACore(prospectId);
      showToast(res.message);
      return;
    }

    // Desde que se pasa a Consulta de Buró (o etapas intermedias), dar de alta automáticamente en Personas
    if (newStage !== 'contacto' && newStage !== 'perdido') {
      const res = await registrarProspectoEnPersonas(prospectId, newStage);
      showToast(res.message);
      return;
    }

    const stageObj = STAGES.find((s) => s.id === newStage);
    const stageName = stageObj ? stageObj.name : newStage;
    const updated: Prospect = {
      ...target,
      stage: newStage,
      daysInStage: 0,
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: `msg-${Date.now()}`,
          author: currentUser?.name || 'Sistema',
          authorEmail: currentUser?.email || 'admin@lanahora.com',
          type: 'sistema',
          content: `Prospecto movido a etapa "${stageName}" arrastrado en Kanban`,
          createdAt: new Date().toLocaleString('es-MX'),
        },
        ...target.messages,
      ],
    };
    updateProspect(updated);
  };

  // Filter prospects con filtro de sucursal activa y búsqueda
  const filteredProspects = prospects.filter((p) => {
    // Filtrado por sucursal seleccionable
    if (selectedSucursal && selectedSucursal !== 'TODAS') {
      const normalize = (s: string) =>
        s
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toUpperCase()
          .trim();

      const normTarget = normalize(selectedSucursal);
      const normCity = normalize(p.city || '');
      const normTeam = normalize(p.salesTeam || '');
      const normCompany = normalize(p.company || '');

      const matchesBranch =
        normCity.includes(normTarget) ||
        normTarget.includes(normCity) ||
        normTeam.includes(normTarget) ||
        normCompany.includes(normTarget);

      if (!matchesBranch) return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      p.opportunityName.toLowerCase().includes(q) ||
      p.firstName.toLowerCase().includes(q) ||
      p.lastName.toLowerCase().includes(q) ||
      p.curp.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      p.origin.toLowerCase().includes(q) ||
      p.advisorName.toLowerCase().includes(q)
    );
  });

  const selectedProspect = prospects.find((p) => p.id === selectedProspectId);

  // If user is not authenticated, show modern Login Screen
  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] text-slate-800 font-sans relative">
        {/* Difuminados Ambientales de Fondo (Luz Mesh Suave de Alta Fidelidad) */}
        <div className="fixed top-[-100px] left-[20%] w-[550px] h-[380px] bg-blue-100/30 rounded-full blur-3xl pointer-events-none animate-ambient-glow z-0" />
        <div className="fixed bottom-[-80px] right-[5%] w-[650px] h-[450px] bg-indigo-50/40 rounded-full blur-3xl pointer-events-none z-0" />

        {/* Menú Principal Superior en Header (Más vista para tablas y dashboards) */}
        <Header
          currentUser={currentUser}
          activeModule={activeModule}
          onModuleChange={(mod, subTab) => {
            setSelectedProspectId(null);
            setActiveModule(mod);
            if (mod === 'cartera') {
              if (subTab === 'legal') {
                setCarteraSubModule('legal');
                setCarteraSubTab('LEGAL');
              } else if (subTab === 'totales') {
                setCarteraSubModule('totales');
              } else {
                setCarteraSubModule('global');
                setCarteraSubTab('TODA');
              }
            }
            if (mod === 'reportes' && subTab) {
              setReporteCategory(subTab as ReporteSuiteCategory);
            }
            if (subTab) {
              setCatalogosActiveTab(subTab as CatalogoTab);
            }
          }}
          onLogout={handleLogout}
          onOpenNewLead={() => setIsNewLeadOpen(true)}
          onToggleMobile={() => setIsMobileNavOpen(!isMobileNavOpen)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* Main Content Workspace - 100% Ancho Completo para Tablas y Dashboards */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-transparent relative z-10">
          <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-transparent overflow-hidden">
            {activeModule === 'core_dashboard' ? (
              <CoreDashboard
                currentUser={currentUser}
                onNavigateToPersonas={() => setActiveModule('personas')}
                onNavigateToDistribuidores={() => setActiveModule('distribuidores')}
                onNavigateToDispersion={() => setActiveModule('dispersion')}
                onNavigateToGestoria={() => setActiveModule('gestoria')}
                onNavigateToPLD={() => setActiveModule('pld')}
              />
            ) : activeModule === 'cartera' ? (
              carteraSubModule === 'totales' ? (
                <TotalesCarteraView
                  currentUser={currentUser}
                  onNavigateToGlobal={(sucursal) => {
                    setCarteraSubModule('global');
                    setCarteraSubTab('TODA');
                  }}
                />
              ) : carteraSubModule === 'legal' ? (
                <GlobalCarteraLegalView currentUser={currentUser} />
              ) : (
                <GlobalCarteraView currentUser={currentUser} initialFilter={carteraSubTab} />
              )
            ) : activeModule === 'catalogos' || activeModule === 'usuarios' ? (
              <UsuariosView currentUser={currentUser} />
            ) : activeModule === 'mesa_credito' ? (
              <MesaCreditoView />
            ) : activeModule === 'gestoria' ? (
              <GestoriaView />
            ) : activeModule === 'reportes' ? (
              <ReportesFinancierosView key={reporteCategory} initialCategory={reporteCategory} />
            ) : activeModule === 'formatos_oficiales' ? (
              <FormatosOficialesView />
            ) : activeModule === 'contabilidad' ? (
              <ContabilidadAvanzadaView />
            ) : activeModule === 'preven' ? (
              <AseguradoraPrevenView />
            ) : activeModule === 'fondeo' ? (
              <FondeoInversionistasView />
            ) : activeModule === 'pld' || activeModule === 'rh' ? (
              <div className="flex-1 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3 shadow-xs">
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#7a4602] bg-amber-50 border border-amber-300/60 inline-block px-2.5 py-1 rounded-full">
                    Alcance Ola 1 · Decisión de Dirección (A5)
                  </p>
                  <h2 className="text-base font-black text-blue-700">
                    {activeModule === 'rh'
                      ? 'Nómina y Capital Humano operan en BUK (Fuera de Ola 1)'
                      : 'PLD Completo programado para Etapa 2'}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Para cumplir la salida a producción de Ola 1 con vistas limpias por rol, este módulo permanece deshabilitado en el menú operativo actual.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveModule('core_dashboard')}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Volver a Inicio
                  </button>
                </div>
              </div>
            ) : activeModule === 'vale_digital' ? (
              <ValeDigitalCanjeView key="canje" initialTab="canje" />
            ) : activeModule === 'simulador' ? (
              <ValeDigitalCanjeView key="simulador" initialTab="simulador" />
            ) : activeModule === 'creditos_individuales' ? (
              <CreditosIndividualesView key="cartera" initialTab="cartera" />
            ) : activeModule === 'matriz_pagos' ? (
              <CreditosIndividualesView key="matriz" initialTab="matriz" />
            ) : activeModule === 'bandeja_dispersiones' ? (
              <BandejaOperacionesView key="dispersiones" initialTab="dispersiones" />
            ) : activeModule === 'solicitudes_digitales' ? (
              <BandejaOperacionesView key="digitales" initialTab="digitales" />
            ) : activeModule === 'buro_credito' ? (
              <BandejaOperacionesView key="buro" initialTab="buro" />
            ) : activeModule === 'valeras' ? (
              <ValerasCambioDatosView key="valeras" initialTab="valeras" />
            ) : activeModule === 'cambio_datos' ? (
              <ValerasCambioDatosView key="cambio_datos" initialTab="cambio_datos" />
            ) : activeModule === 'notas_contrato' ? (
              <ValerasCambioDatosView key="notas_contrato" initialTab="notas_contrato" />
            ) : activeModule === 'metas_colocacion' ? (
              <ValerasCambioDatosView key="metas" initialTab="metas" />
            ) : activeModule === 'bancos_caja' ? (
              <BancosTesoreriaView key="caja" initialTab="caja" />
            ) : activeModule === 'bancos_movimientos' ? (
              <BancosTesoreriaView key="movimientos" initialTab="movimientos" />
            ) : activeModule === 'corte_caja' ? (
              <BancosTesoreriaView key="corte" initialTab="corte" />
            ) : activeModule === 'conciliacion_bancos' ? (
              <BancosTesoreriaView key="conciliacion" initialTab="conciliacion" />
            ) : activeModule === 'comunicaciones' ? (
              <ComunicacionesEncuestasView />
            ) : activeModule === 'catalogos_maestros' ? (
              <SistemaCatalogosUtileriasView key="catalogos" initialSection="catalogos" />
            ) : activeModule === 'parametros_sistema' ? (
              <SistemaCatalogosUtileriasView key="parametros" initialSection="parametros" />
            ) : activeModule === 'utilerias_admin' ? (
              <SistemaCatalogosUtileriasView key="utilerias" initialSection="utilerias" />
            ) : activeModule === 'personas' ? (
              <PersonasView currentUser={currentUser} />
            ) : activeModule === 'coordinadores' ? (
              <CoordinadoresView currentUser={currentUser} />
            ) : activeModule === 'sucursales' ? (
              <SucursalesView currentUser={currentUser} />
            ) : activeModule === 'distribuidores' ? (
              <DistribuidoresView currentUser={currentUser} />
            ) : activeModule === 'dispersion' ? (
              <DispersionView currentUser={currentUser} />
            ) : activeModule === 'integraciones' ? (
              <IntegracionesView />
            ) : activeModule === 'configuracion' ? (
              <div className="p-6 overflow-y-auto flex-1">
                <ConfiguracionView currentUser={currentUser} />
              </div>
            ) : activeModule === 'lanatienda' ? (
              <LanaTiendaExtView />
            ) : activeModule === 'notificaciones' ? (
              <NotificationManagerView />
            ) : activeModule === 'reglas' ? (
              <BusinessRulesView />
            ) : activeModule === 'soporte' ? (
              <SoporteTicketsView currentUser={currentUser} />
            ) : activeModule === 'lanapp' ? (
              <LanAppView onNavigateToDispersion={() => setActiveModule('dispersion')} />
            ) : activeModule === 'asesores' ? (
              <div className="p-4 flex justify-center">
                <MobileAdvisorApp
                  user={currentUser}
                  prospects={prospects}
                  onAddNewProspect={handleAddMobileLead}
                  onLogout={handleLogout}
                  onSwitchToDesktop={() => setActiveModule('crm')}
                />
              </div>
            ) : (
              /* MODULE CRM DESKTOP */
              selectedProspect ? (
                <LeadDetailView
                  prospect={selectedProspect}
                  onBack={() => setSelectedProspectId(null)}
                  onUpdate={handleUpdateProspect}
                  onVerPerfilCore={handleVerPerfilDv}
                />
              ) : currentView === 'kanban' ? (
                <KanbanBoard
                  prospects={filteredProspects}
                  onSelectProspect={(p) => setSelectedProspectId(p.id)}
                  onQuickAdd={(st) => {
                    setQuickAddStage(st);
                    setIsNewLeadOpen(true);
                  }}
                  onMoveStage={handleMoveStage}
                  onPasarACore={handlePasarACore}
                  onVerPerfilCore={handleVerPerfilDv}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onToggleView={(v) => setCurrentView(v)}
                  selectedSucursal={selectedSucursal}
                  onSelectSucursal={setSelectedSucursal}
                  onMetaWebhookLead={(p) => {
                    addProspect(p);
                    showToast(`Lead recibido por Webhook Meta Lead Ads: ${p.opportunityName}`);
                  }}
                />
              ) : (
                <TableView
                  prospects={filteredProspects}
                  onSelectProspect={(p) => setSelectedProspectId(p.id)}
                  onToggleView={(v) => setCurrentView(v)}
                  selectedSucursal={selectedSucursal}
                  onSelectSucursal={setSelectedSucursal}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onQuickAdd={(st) => {
                    setQuickAddStage(st);
                    setIsNewLeadOpen(true);
                  }}
                />
              )
            )}
          </main>

          <NewLeadModal
            isOpen={isNewLeadOpen}
            onClose={() => setIsNewLeadOpen(false)}
            defaultStage={quickAddStage}
            onCreate={handleCreateLead}
          />

          {/* Level 3 Security: 15-Minute Banking Inactivity Auto-Logout Watcher */}
          <InactivityTimeoutModal onLogout={handleLogout} />

          {/* Chat Emergente Flotante de Soporte & Mesa de Ayuda (Siempre Disponible) */}
          <FloatingSupportWidget currentUser={currentUser} />

          {/* Toast Notification Flotante */}
          {toastMessage && (
            <div className="fixed bottom-24 right-6 z-[140] bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs font-bold flex items-center gap-2 animate-in slide-in-from-bottom-3 duration-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Modal Oficial de Perfil Distribuidor abierto directamente desde CRM */}
          {selectedDvForModal && (
            <PerfilDistribuidorModal
              isOpen={selectedDvForModal !== null}
              onClose={() => setSelectedDvForModal(null)}
              distribuidor={selectedDvForModal}
            />
          )}
        </div>
      </div>
    );
}
