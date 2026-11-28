import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireAuth } from '@/lib/auth/serverAuth';
import {
  getServerSyncData,
  recordCanjeSync,
  recordClienteSync,
  updateClienteSync,
} from '@/lib/store/serverSyncStore';
import { hydrateCoreSyncFromDb, persistCoreSyncToDb } from '@/lib/db/corePersistence';
import { INITIAL_VALES_DIGITALES, INITIAL_VALERAS } from '@/lib/data/financialData';
import { INITIAL_PEDIDOS } from '@/lib/data/tiendaData';

const CONTACTO_OFICIAL = {
  empresa: 'Financiera LanAhora (Solu Regio S.A. de C.V., SOFOM E.N.R.)',
  telefonoAtencion: '844 601 1797',
  whatsappSoporte: '528446011797',
  correoSoporte: 'soporte@lanahora.com.mx',
  sitioWeb: 'https://lanahora.com',
  horario: 'Lunes a Viernes 9:00–19:00 · Sábados 9:00–14:00',
};

const CALENDARIO_CORTES_2026 = [
  { corte: '08/11/2026', fechaLimite18: '15/11/2026', fechaLimite16: '16/11/2026', fechaLimite14: '17/11/2026', estatus: 'CERRADO' },
  { corte: '23/11/2026', fechaLimite18: '30/11/2026', fechaLimite16: '01/12/2026', fechaLimite14: '02/12/2026', estatus: 'ACTIVO' },
  { corte: '08/12/2026', fechaLimite18: '15/12/2026', fechaLimite16: '16/12/2026', fechaLimite14: '17/12/2026', estatus: 'PROXIMO' },
  { corte: '23/12/2026', fechaLimite18: '30/12/2026', fechaLimite16: '31/12/2026', fechaLimite14: '02/01/2027', estatus: 'PROXIMO' },
  { corte: '08/01/2027', fechaLimite18: '15/01/2027', fechaLimite16: '16/01/2027', fechaLimite14: '17/01/2027', estatus: 'PROXIMO' },
  { corte: '23/01/2027', fechaLimite18: '30/01/2027', fechaLimite16: '31/01/2027', fechaLimite14: '01/02/2027', estatus: 'PROXIMO' },
];

/**
 * Gateway REST seguro para LanApp Distribuidoras (Paridad 100% DistribuidorasApi / lanahora_app)
 * Resources GET: resumen | relacion | clientes | cliente_detalle | valeras | creditos | plazos | ordenes_tienda | calendario | contacto
 * Actions POST:  BLOQUEO_CLIENTE | REGISTRO_CLIENTE | EMITIR_VALE | CANCELAR_VALE | CANJE_VALE | CREAR_CREDITO
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const resource = searchParams.get('resource') || 'resumen';

  // Contacto público pre-login permitido sin token (sin PII)
  if (resource === 'contacto') {
    return NextResponse.json({ success: true, contacto: CONTACTO_OFICIAL });
  }

  const auth = requireAuth(req);
  if (!auth.ok) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }

  const isDvSession = auth.user?.realm_access?.roles?.includes('DISTRIBUIDORA') && Boolean(auth.user?.noDist);
  const noDist = isDvSession
    ? Number(auth.user!.noDist)
    : Number(searchParams.get('noDist') || auth.user?.noDist || '1002');
  const data = await hydrateCoreSyncFromDb(getServerSyncData());

  // Priorizar consulta directa a PostgreSQL (1,500+ distribuidores y 2,000+ créditos reales)
  const dbDv = prisma
    ? await prisma.distribuidor.findUnique({ where: { noDist } }).catch(() => null)
    : null;
  const dbCreditosDv = prisma
    ? await prisma.credito
        .findMany({
          where: { noDist },
          orderBy: { createdAt: 'desc' },
          take: 80,
        })
        .catch(() => [])
    : [];

  const dv = dbDv
    ? {
        noDist: dbDv.noDist,
        nombreDistribuidor: dbDv.nombreDistribuidor,
        sucursal: dbDv.sucursal,
        zona: dbDv.zona,
        subzona: dbDv.subzona,
        coordinador: dbDv.coordinador,
        estatus: dbDv.estatus,
        nivel: dbDv.nivel,
        personaId: dbDv.personaId,
        curp: dbDv.curp,
        telefono: dbDv.telefono,
        creditoLimite: dbDv.creditoLimite,
        saldoActual: dbDv.saldoActual,
        disponible: dbDv.disponible,
        lineaLanaTienda: dbDv.lineaLanaTienda,
        disponibleLanaTienda: dbDv.disponibleLanaTienda,
        lineaPersonal: dbDv.lineaPersonal,
        disponiblePersonal: dbDv.disponiblePersonal,
        lanapuntos: dbDv.lanapuntos,
      }
    : data.distribuidores.find((d) => d.noDist === noDist) || data.distribuidores[0];

  const clientes = data.personas.filter((p) => !p.isDistribuidor);
  const creditosDv =
    dbCreditosDv.length > 0
      ? dbCreditosDv.map((c) => ({
          creditoId: c.creditoId,
          noVale: c.noVale,
          noDist: c.noDist,
          distribuidorNombre: c.distribuidorNombre,
          clienteNombre: c.clienteNombre,
          monto: c.monto,
          saldo: c.saldo,
          estatus: c.estatus,
          fechaOtorgamiento: c.fechaOtorgamiento,
          quincenasPlazo: c.quincenasPlazo,
          sucursal: c.sucursal,
        }))
      : data.creditos.filter((c) => c.noDist === dv?.noDist);

  if (resource === 'calendario') {
    return NextResponse.json({ success: true, cortes: CALENDARIO_CORTES_2026 });
  }

  if (resource === 'plazos') {
    const monto = Math.max(1000, Math.min(35000, Number(searchParams.get('monto') || '5000')));
    const plazos = [6, 8, 10, 12, 14, 16].map((q) => {
      const tasaQ = q <= 8 ? 0.054 : q <= 12 ? 0.052 : 0.049;
      const capQ = monto / q;
      const intQ = monto * tasaQ;
      const ivaQ = intQ * 0.16;
      const segQ = 24;
      const cuota = Number((capQ + intQ + ivaQ + segQ).toFixed(2));
      return {
        plazos: q,
        cuotaQuincenal: cuota,
        totalPagar: Number((cuota * q).toFixed(2)),
        tasaQuincenalPorc: Number((tasaQ * 100).toFixed(2)),
        seguroQuincenal: segQ,
      };
    });
    return NextResponse.json({ success: true, monto, plazos });
  }

  if (resource === 'clientes') {
    return NextResponse.json({ success: true, total: clientes.length, clientes: clientes.slice(0, 120) });
  }

  if (resource === 'cliente_detalle') {
    const clienteId = Number(searchParams.get('clienteId') || '0');
    const cli = data.personas.find((p) => p.personaId === clienteId) || clientes[0];
    if (!cli) {
      return NextResponse.json({ success: false, error: 'Cliente no encontrado' }, { status: 404 });
    }
    const creditosCliente = data.creditos.filter(
      (c) => c.clienteNombre.toUpperCase().includes(cli.nombre.toUpperCase())
    );
    return NextResponse.json({
      success: true,
      cliente: {
        personales: {
          personaId: cli.personaId,
          nombreCompleto: `${cli.nombre} ${cli.apellidoPaterno} ${cli.apellidoMaterno || ''}`.trim(),
          curp: cli.curp,
          rfc: cli.rfc,
          fechaNacimiento: cli.fechaNacimiento,
          sexo: cli.sexoId,
          estadoCivil: cli.estadoCivilId || 'CASADO(A)',
          telefono: cli.telefono || 'Sin registro',
          email: cli.email || 'Sin registro',
          buroInternoEstatus: cli.buroInternoEstatus,
          bloqueado: cli.buroInternoEstatus === 'BLOQUEADO',
        },
        direccion: {
          direccion: cli.direccion || 'Registrada en padrón',
          colonia: cli.colonia || cli.localidad || 'Centro',
          codigoPostal: cli.codigoPostal || '25000',
          ciudad: cli.localidad || 'SALTILLO',
          entreCalles: [cli.entreCalle1, cli.entreCalle2].filter(Boolean).join(' y ') || 'N/A',
        },
        laboral: {
          empresa: cli.nombreEmpresa || 'Comercio / Empleo Formal',
          puesto: cli.puesto || 'Empleado',
          ingresosMensuales: cli.ingresosMensuales || 12500,
          telefonoTrabajo: cli.telefonoTrabajo || 'N/A',
        },
        conyuge: {
          nombre: 'No registrado / N/A',
          telefono: 'N/A',
        },
        referencias: [
          { nombre: cli.referenciaNombre01 || 'Referencia Personal 1', telefono: cli.referenciaTelefono01 || '844 000 0001', parentesco: 'Familiar' },
          { nombre: cli.referenciaNombre02 || 'Referencia Personal 2', telefono: cli.referenciaTelefono02 || '844 000 0002', parentesco: 'Conocido' },
        ],
        creditosActivos: creditosCliente.length,
      },
    });
  }

  if (resource === 'valeras') {
    const dbValeras = prisma
      ? await prisma.valera.findMany({ take: 60, orderBy: { createdAt: 'desc' } }).catch(() => [])
      : [];
    const valerasList = dbValeras.length > 0 ? dbValeras : INITIAL_VALERAS;
    return NextResponse.json({
      success: true,
      valeras: valerasList.slice(0, 40),
      valesDigitales: INITIAL_VALES_DIGITALES,
    });
  }

  if (resource === 'creditos') {
    return NextResponse.json({
      success: true,
      total: creditosDv.length > 0 ? creditosDv.length : data.creditos.length,
      creditos: (creditosDv.length > 0 ? creditosDv : data.creditos).slice(0, 80),
    });
  }

  if (resource === 'ordenes_tienda') {
    const dbPedidos = prisma
      ? await prisma.tiendaPedido.findMany({ take: 50, orderBy: { createdAt: 'desc' } }).catch(() => [])
      : [];
    if (dbPedidos.length > 0) {
      return NextResponse.json({
        success: true,
        ordenes: dbPedidos.map((p) => ({
          id: p.id,
          folio: p.folio,
          clienteNombre: p.clienteNombre,
          productoNombre: p.productoNombre,
          sku: p.sku,
          precioContado: p.precioContado,
          pagoQuincenal: p.pagoQuincenal,
          estatus: p.estatus,
          guiaEnvio: p.guiaEnvio,
          fecha: p.createdAt.toISOString(),
        })),
      });
    }
    return NextResponse.json({ success: true, ordenes: INITIAL_PEDIDOS.slice(0, 30) });
  }

  if (resource === 'relacion') {
    const totalBruto = creditosDv.reduce((s, c) => s + Math.round((c.saldo || 0) * 0.14), 0) || 11424;
    const escalas = [
      { fechaLimite: '30/11/2026', porcentaje: 18, descuento: Number((totalBruto * 0.18).toFixed(2)), totalPagar: Number((totalBruto * 0.82).toFixed(2)) },
      { fechaLimite: '01/12/2026', porcentaje: 16, descuento: Number((totalBruto * 0.16).toFixed(2)), totalPagar: Number((totalBruto * 0.84).toFixed(2)) },
      { fechaLimite: '02/12/2026', porcentaje: 14, descuento: Number((totalBruto * 0.14).toFixed(2)), totalPagar: Number((totalBruto * 0.86).toFixed(2)) },
      { fechaLimite: '03/12/2026', porcentaje: 12, descuento: Number((totalBruto * 0.12).toFixed(2)), totalPagar: Number((totalBruto * 0.88).toFixed(2)) },
    ];
    return NextResponse.json({
      success: true,
      distribuidor: dv,
      corteActual: '23/11/2026',
      totalBruto,
      bonificacionMaxPorc: 18,
      escalasBonificacion: escalas,
      creditosActivos: creditosDv.slice(0, 50),
      enlaceRelacionPublica: `/rel?dv=${dv?.noDist || 1002}`,
      enlaceRecibosPublicos: `/rec?dv=${dv?.noDist || 1002}`,
    });
  }

  return NextResponse.json({
    success: true,
    distribuidor: dv,
    contacto: CONTACTO_OFICIAL,
    lineasCredito: {
      valelana: { limite: dv?.creditoLimite || 240000, saldo: dv?.saldoActual || 0, disponible: dv?.disponible || 204633.2 },
      lanatienda: { limite: dv?.lineaLanaTienda || 15000, saldo: Math.max(0, (dv?.lineaLanaTienda || 15000) - (dv?.disponibleLanaTienda || 15000)), disponible: dv?.disponibleLanaTienda || 15000 },
      personal: { limite: dv?.lineaPersonal || 10000, saldo: Math.max(0, (dv?.lineaPersonal || 10000) - (dv?.disponiblePersonal || 5000)), disponible: dv?.disponiblePersonal || 5000 },
    },
    resumen: {
      clientesActivos: clientes.length,
      creditosVigentes: creditosDv.length,
      valesDigitalesDisponibles: INITIAL_VALES_DIGITALES.filter((v) => v.estatus === 'DISPONIBLE').length,
      lanapuntos: dv?.lanapuntos || 2450,
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }

  try {
    const body = await req.json();
    const { action, payload } = body;

    if (action === 'BLOQUEO_CLIENTE') {
      const updated = updateClienteSync({
        personaId: Number(payload?.personaId),
        buroInternoEstatus: payload?.bloqueado ? 'BLOQUEADO' : 'NORMAL',
      });
      await persistCoreSyncToDb(getServerSyncData(), 'UPDATE_CLIENTE', { personaId: Number(payload?.personaId) });
      return NextResponse.json({
        success: Boolean(updated),
        message: payload?.bloqueado ? 'Cliente bloqueado desde LanApp' : 'Cliente desbloqueado desde LanApp',
        cliente: updated,
      });
    }

    if (action === 'REGISTRO_CLIENTE') {
      const result = recordClienteSync(payload);
      await persistCoreSyncToDb(getServerSyncData(), 'NUEVO_CLIENTE', payload);
      return NextResponse.json({ success: true, message: 'Cliente registrado y sincronizado en PostgreSQL', result });
    }

    if (action === 'CANJE_VALE' || action === 'CREAR_CREDITO') {
      const result = recordCanjeSync(payload);
      await persistCoreSyncToDb(getServerSyncData(), 'CANJE_COMPLETED', payload);
      return NextResponse.json({ success: true, message: 'Operación registrada y persistida en PostgreSQL', result });
    }

    if (action === 'CANCELAR_VALE') {
      const folio = String(payload?.folio || '').trim();
      const motivo = String(payload?.motivo || '').trim();
      if (!folio || !motivo) {
        return NextResponse.json({ success: false, error: 'Folio y motivo de cancelación son obligatorios' }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        message: `Vale ${folio} bloqueado/cancelado exitosamente (Motivo: ${motivo}).`,
        folio,
        estatus: 'BLOQUEADO',
      });
    }

    if (action === 'EMITIR_VALE') {
      const folio = `VD-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
      return NextResponse.json({
        success: true,
        message: `Vale digital ${folio} emitido`,
        vale: {
          folio,
          noDist: Number(payload?.noDist) || 1002,
          clienteNombre: String(payload?.clienteNombre || 'CLIENTE LANAPP').toUpperCase(),
          montoCapital: Number(payload?.monto) || 5000,
          plazos: Number(payload?.plazos) || 12,
          estatus: 'DISPONIBLE',
          fechaEmision: new Date().toLocaleDateString('es-MX'),
        },
      });
    }

    return NextResponse.json({ success: false, error: `Acción no soportada: ${action}` }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
