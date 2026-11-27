'use client';

import React, { useState } from 'react';
import { Image as ImageIcon, Plus, RefreshCw, CheckCircle2, Globe, Trash2 } from 'lucide-react';
import LanaTiendaAdminView from '@/components/LanaTiendaAdminView';
import { INITIAL_TIENDA_CMS_BANNERS } from '@/lib/data/financialData';
import { TiendaCmsBanner } from '@/types/financial';

const LEGACY_PROVIDERS = [
  { id: 'promologistics', nombre: 'Promologistics API v2', productosSync: 1842, webhook: '/api/tienda/proveedores/webhook?provider=promologistics', ultimoSync: 'Hace 14 min', estatus: 'CONECTADO' },
  { id: 'comercia', nombre: 'Comercia Mayorista (MongoDB Bot)', productosSync: 965, webhook: '/api/tienda/proveedores/webhook?provider=comercia', ultimoSync: 'Hace 14 min', estatus: 'CONECTADO' },
  { id: 'linio', nombre: 'Linio / Falabella Marketplace', productosSync: 412, webhook: '/api/tienda/proveedores/webhook?provider=linio', ultimoSync: 'Hace 32 min', estatus: 'CONECTADO' },
  { id: 'claro', nombre: 'Claro Shop Catálogo', productosSync: 280, webhook: '/api/tienda/proveedores/webhook?provider=claro', ultimoSync: 'Hace 1 h', estatus: 'LISTO_CONFIG' },
];

export default function LanaTiendaExtView() {
  const [subTab, setSubTab] = useState<'admin' | 'cms' | 'bot'>('admin');
  const [banners, setBanners] = useState<TiendaCmsBanner[]>(INITIAL_TIENDA_CMS_BANNERS);
  const [newTitle, setNewTitle] = useState('');
  const [newTipo, setNewTipo] = useState<TiendaCmsBanner['tipo']>('BANNER_WEB');
  const [newUrl, setNewUrl] = useState('/tienda');
  const [syncing, setSyncing] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  const handleAddBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: TiendaCmsBanner = {
      id: `cms-${Date.now()}`,
      titulo: newTitle,
      tipo: newTipo,
      categoriaDestino: 'Destacados',
      urlDestino: newUrl,
      gradiente: 'from-blue-600 to-indigo-700',
      activo: true,
      orden: banners.length + 1,
      vigenciaHasta: '31/12/2026',
    };
    setBanners((prev) => [item, ...prev]);
    setNewTitle('');
    notify(`Elemento CMS "${item.titulo}" publicado para LanaTienda.`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-300/60 text-xs font-bold">
          {[
            { id: 'admin', label: 'Pedidos, Incidencias y Proveedores' },
            { id: 'cms', label: 'CMS Banners, Popups y Anuncios Móviles' },
            { id: 'bot', label: 'Adaptadores Promologistics/Comercia/Linio/Claro & TiendaBot' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                subTab === t.id ? 'bg-white text-blue-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <a
          href="/tienda"
          target="_blank"
          rel="noreferrer"
          className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Globe className="w-3.5 h-3.5" /> Abrir Tienda Pública (/tienda)
        </a>
      </div>

      {toast && (
        <div className="mx-5 mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {subTab === 'admin' && <LanaTiendaAdminView />}

      {subTab === 'cms' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          <form onSubmit={handleAddBanner} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="text-[10px] font-bold uppercase text-slate-500">Título del Banner / Popup / Anuncio Móvil</label>
              <input
                required
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ej. Promoción Navideña 16 Quincenas Sin Intereses"
                className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500">Ubicación (LanatiendaWeb Admin)</label>
              <select value={newTipo} onChange={(e) => setNewTipo(e.target.value as TiendaCmsBanner['tipo'])} className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold">
                <option value="BANNER_WEB">Banner Principal Web</option>
                <option value="POPUP_INICIO">Popup de Inicio</option>
                <option value="ANUNCIO_MOVIL">Anuncio App Móvil</option>
              </select>
            </div>
            <button type="submit" className="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Publicar en CMS
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {banners.map((b) => (
              <div key={b.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <div className={`p-4 bg-gradient-to-r ${b.gradiente} text-white flex items-center justify-between`}>
                  <div>
                    <span className="text-[9px] font-extrabold uppercase bg-white/20 px-2 py-0.5 rounded-full">{b.tipo}</span>
                    <h4 className="text-sm font-black mt-1">{b.titulo}</h4>
                  </div>
                  <ImageIcon className="w-6 h-6 opacity-70" />
                </div>
                <div className="p-3.5 flex items-center justify-between">
                  <div className="text-[11px] text-slate-500 font-mono">
                    Destino: <strong>{b.urlDestino}</strong> · Vigencia {b.vigenciaHasta}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, activo: !x.activo } : x)))}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${b.activo ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'}`}
                    >
                      {b.activo ? 'ACTIVO' : 'OCULTO'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBanners((prev) => prev.filter((x) => x.id !== b.id))}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'bot' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 text-xs">
          {LEGACY_PROVIDERS.map((prov) => (
            <div key={prov.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-black text-slate-900">{prov.nombre}</h4>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                    {prov.estatus}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono mt-1">
                  SKUs indexados: <strong>{prov.productosSync}</strong> · Webhook: {prov.webhook} · Último sync: {prov.ultimoSync}
                </p>
              </div>
              <button
                type="button"
                disabled={syncing === prov.id}
                onClick={() => {
                  setSyncing(prov.id);
                  setTimeout(() => {
                    setSyncing(null);
                    notify(`TiendaBot completó sincronización de catálogo y precios para ${prov.nombre} (${prov.productosSync} SKUs).`);
                  }, 700);
                }}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing === prov.id ? 'animate-spin' : ''}`} />
                <span>{syncing === prov.id ? 'Sincronizando...' : 'Ejecutar TiendaBot Sync'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
