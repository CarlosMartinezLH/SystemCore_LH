import { prisma, withPrismaSafe } from '@/lib/db/prisma';
import { CoreSyncData } from '@/lib/store/serverSyncStore';

let hydratedOnce = false;

/**
 * Hidrata el store en memoria desde PostgreSQL (`CoreSnapshot`) la primera vez
 * que arranca el proceso de Node/Next.js, garantizando persistencia real entre reinicios.
 */
export async function hydrateCoreSyncFromDb(current: CoreSyncData): Promise<CoreSyncData> {
  if (hydratedOnce || !prisma) return current;
  hydratedOnce = true;

  return withPrismaSafe(async (db) => {
    const snap = await db.coreSnapshot.findUnique({ where: { key: 'core_sync_v1' } });
    if (snap && snap.data && typeof snap.data === 'object') {
      const saved = snap.data as Partial<CoreSyncData>;
      if (Array.isArray(saved.personas)) current.personas = saved.personas;
      if (Array.isArray(saved.distribuidores)) current.distribuidores = saved.distribuidores;
      if (Array.isArray(saved.dispersiones)) current.dispersiones = saved.dispersiones;
      if (Array.isArray(saved.pagos)) current.pagos = saved.pagos;
      if (Array.isArray(saved.creditos)) current.creditos = saved.creditos;
      if (Array.isArray(saved.prospects)) current.prospects = saved.prospects;
      if (Array.isArray(saved.notifications)) current.notifications = saved.notifications;
      if (saved.notificationRules) current.notificationRules = saved.notificationRules;
      if (Array.isArray(saved.clabesVirtuales)) current.clabesVirtuales = saved.clabesVirtuales;
      if (Array.isArray(saved.speiInboundPagos)) current.speiInboundPagos = saved.speiInboundPagos;
      if (typeof saved.lastUpdate === 'number') current.lastUpdate = saved.lastUpdate;
    }
    return current;
  }, current);
}

/**
 * Persiste el estado completo en `CoreSnapshot` + actualiza las tablas relacionales
 * principales en PostgreSQL para consultas SQL/BI/Prisma Studio.
 */
export async function persistCoreSyncToDb(data: CoreSyncData, action?: string, payload?: Record<string, unknown>) {
  await withPrismaSafe(async (db) => {
    await db.coreSnapshot.upsert({
      where: { key: 'core_sync_v1' },
      update: { data: data as unknown as object },
      create: { key: 'core_sync_v1', data: data as unknown as object },
    });

    if (action === 'UPDATE_DISTRIBUIDOR' && payload && typeof payload.noDist === 'number') {
      const dv = data.distribuidores.find((d) => d.noDist === payload.noDist);
      if (dv) {
        await db.distribuidor.upsert({
          where: { noDist: dv.noDist },
          update: {
            saldoActual: dv.saldoActual,
            disponible: dv.disponible,
            creditoLimite: dv.creditoLimite,
            estatus: dv.estatus,
            nivel: dv.nivel,
            payload: dv as unknown as object,
          },
          create: {
            noDist: dv.noDist,
            nombreDistribuidor: dv.nombreDistribuidor,
            sucursal: dv.sucursal,
            zona: dv.zona,
            subzona: dv.subzona,
            coordinador: dv.coordinador,
            estatus: dv.estatus,
            nivel: dv.nivel,
            personaId: dv.personaId,
            curp: dv.curp,
            telefono: dv.telefono,
            creditoLimite: dv.creditoLimite,
            saldoActual: dv.saldoActual,
            disponible: dv.disponible,
            payload: dv as unknown as object,
          },
        });
      }
    }

    if ((action === 'NUEVO_CLIENTE' || action === 'UPDATE_CLIENTE') && data.personas.length > 0) {
      const latest =
        payload && typeof payload.personaId === 'number'
          ? data.personas.find((p) => p.personaId === payload.personaId)
          : data.personas[0];
      if (latest) {
        await db.persona.upsert({
          where: { personaId: latest.personaId },
          update: {
            nombre: latest.nombre,
            apellidoPaterno: latest.apellidoPaterno,
            apellidoMaterno: latest.apellidoMaterno || '',
            categoria: latest.categoria || (latest.isDistribuidor ? 'DV' : 'CF'),
            buroInternoEstatus: latest.buroInternoEstatus,
            pagareCantidad: latest.pagareCantidad || 0,
            payload: latest as unknown as object,
          },
          create: {
            personaId: latest.personaId,
            nombre: latest.nombre,
            apellidoPaterno: latest.apellidoPaterno,
            apellidoMaterno: latest.apellidoMaterno || '',
            curp: latest.curp || `CURP${latest.personaId}`,
            rfc: latest.rfc || '',
            categoria: latest.categoria || (latest.isDistribuidor ? 'DV' : 'CF'),
            buroInternoEstatus: latest.buroInternoEstatus,
            pagareEstatusId: latest.pagareEstatusId,
            pagareCantidad: latest.pagareCantidad || 0,
            isDistribuidor: Boolean(latest.isDistribuidor),
            payload: latest as unknown as object,
          },
        });
      }
    }

    if (action === 'CANJE_COMPLETED' && data.creditos.length > 0) {
      const cr = data.creditos[0];
      await db.credito.upsert({
        where: { creditoId: cr.creditoId },
        update: { saldo: cr.saldo, estatus: cr.estatus },
        create: {
          creditoId: cr.creditoId,
          noVale: cr.noVale,
          noDist: cr.noDist,
          distribuidorNombre: cr.distribuidorNombre,
          clienteNombre: cr.clienteNombre,
          monto: cr.monto,
          saldo: cr.saldo,
          estatus: cr.estatus,
          fechaOtorgamiento: cr.fechaOtorgamiento,
          quincenasPlazo: cr.quincenasPlazo,
          sucursal: cr.sucursal || 'SALTILLO',
          payload: cr as unknown as object,
        },
      });
    }

    if (action === 'REGISTRAR_PAGO' && data.pagos.length > 0) {
      const pg = data.pagos[0];
      await db.pago.upsert({
        where: { id: pg.id },
        update: {},
        create: {
          id: pg.id,
          folio: pg.referencia || pg.id,
          noDist: pg.noDist ?? 0,
          distribuidorNombre: pg.distribuidorNombre || 'DISTRIBUIDOR LANAHORA',
          monto: pg.monto,
          medioPago: pg.medioPago,
          referencia: pg.referencia,
          fechaHora: pg.fechaPago || new Date().toLocaleString('es-MX'),
          estatus: pg.estatus,
        },
      });
    }

    return true;
  }, false);
}

export async function recordVisitaGpsInDb(visita: {
  folioQr: string;
  noDist: number;
  tipoGestionId: number;
  lat: number;
  lng: number;
  montoPromesa: number;
  fechaPromesa: string | null;
  observaciones: string;
  usuario?: string;
}) {
  return withPrismaSafe(async (db) => {
    return db.visitaMovilGps.create({
      data: {
        id: `vis-${Date.now()}`,
        folioQr: visita.folioQr,
        noDist: visita.noDist,
        tipoGestionId: visita.tipoGestionId,
        lat: visita.lat,
        lng: visita.lng,
        montoPromesa: visita.montoPromesa,
        fechaPromesa: visita.fechaPromesa,
        observaciones: visita.observaciones,
        usuario: visita.usuario || 'Oficina Virtual',
      },
    });
  }, null);
}
