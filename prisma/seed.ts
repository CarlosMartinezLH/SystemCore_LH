import { PrismaClient } from '@prisma/client';
import {
  INITIAL_PERSONAS,
  INITIAL_DISTRIBUIDORES,
  INITIAL_CREDITOS,
  INITIAL_DISPERSIONES,
  INITIAL_PAGOS,
} from '../src/lib/data/coreData';
import { INITIAL_PROSPECTS } from '../src/lib/data/initialData';
import {
  INITIAL_VALERAS,
  INITIAL_BURO_SOLICITUDES,
  INITIAL_NOTAS_CONTRATO,
  INITIAL_CUENTAS_BANCARIAS,
  INITIAL_MOVIMIENTOS_BANCO,
  INITIAL_CORTES_CAJA,
  INITIAL_PAGOS_CONCILIACION,
  INITIAL_PARAMETROS_SISTEMA,
} from '../src/lib/data/financialData';
import { INITIAL_PEDIDOS } from '../src/lib/data/tiendaData';
import { INSTITUTIONAL_USERS } from '../src/types/auth';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de LanAhora SystemCore en PostgreSQL 16...');

  // 1. Sucursales base
  const sucursalesSeed = [
    { id: 'suc-corp', clave: 'SUC-CORP', nombre: 'Corporativo Saltillo', estado: 'Coahuila', gerente: 'Carlos Martínez', estatus: 'ACTIVA' },
    { id: 'suc-slt', clave: 'SUC-SLT-CEN', nombre: 'SALTILLO', estado: 'Coahuila', gerente: 'Ana Laura Garza', estatus: 'ACTIVA' },
    { id: 'suc-trn', clave: 'SUC-TRN-CEN', nombre: 'TORREÓN', estado: 'Coahuila', gerente: 'Alberto Ponce Duran', estatus: 'ACTIVA' },
    { id: 'suc-gzp', clave: 'SUC-GZP-CEN', nombre: 'GÓMEZ PALACIO', estado: 'Durango', gerente: 'Roberto Méndez', estatus: 'ACTIVA' },
    { id: 'suc-mva', clave: 'SUC-MVA-CEN', nombre: 'MONCLOVA', estado: 'Coahuila', gerente: 'Roberto Hernández', estatus: 'ACTIVA' },
  ];
  for (const s of sucursalesSeed) {
    await prisma.sucursal.upsert({ where: { id: s.id }, update: s, create: s });
  }

  // 2. Usuarios Institucionales
  for (const u of INSTITUTIONAL_USERS) {
    await prisma.usuarioInstitucional.upsert({
      where: { email: u.email },
      update: { nombre: u.name, rol: u.role, sucursal: u.branch || 'SALTILLO' },
      create: {
        id: u.id,
        nombre: u.name,
        email: u.email,
        puesto: u.roleLabel,
        rol: u.role,
        sucursal: u.branch || 'SALTILLO',
        alcance: u.role === 'ADMINISTRADOR' ? 'ALL' : 'BRANCH',
        estatus: 'ACTIVO',
      },
    });
  }

  // 3. Personas
  for (const p of INITIAL_PERSONAS) {
    await prisma.persona.upsert({
      where: { personaId: p.personaId },
      update: {
        nombre: p.nombre,
        apellidoPaterno: p.apellidoPaterno,
        apellidoMaterno: p.apellidoMaterno || '',
        categoria: p.categoria || (p.isDistribuidor ? 'DV' : 'CF'),
        buroInternoEstatus: p.buroInternoEstatus,
        pagareCantidad: p.pagareCantidad || 0,
        payload: p as unknown as object,
      },
      create: {
        personaId: p.personaId,
        nombre: p.nombre,
        apellidoPaterno: p.apellidoPaterno,
        apellidoMaterno: p.apellidoMaterno || '',
        curp: p.curp || `CURP${p.personaId}`,
        rfc: p.rfc || '',
        categoria: p.categoria || (p.isDistribuidor ? 'DV' : 'CF'),
        telefono: p.telefono || null,
        direccion: p.direccion || null,
        buroInternoEstatus: p.buroInternoEstatus,
        pagareEstatusId: p.pagareEstatusId,
        pagareCantidad: p.pagareCantidad || 0,
        isDistribuidor: Boolean(p.isDistribuidor),
        distribuidorId: p.distribuidorId || null,
        scoreBuro: p.scoreBuro || null,
        payload: p as unknown as object,
      },
    });
  }

  // 4. Distribuidores
  for (const d of INITIAL_DISTRIBUIDORES) {
    await prisma.distribuidor.upsert({
      where: { noDist: d.noDist },
      update: {
        saldoActual: d.saldoActual,
        disponible: d.disponible,
        creditoLimite: d.creditoLimite,
        estatus: d.estatus,
        nivel: d.nivel,
        payload: d as unknown as object,
      },
      create: {
        noDist: d.noDist,
        nombreDistribuidor: d.nombreDistribuidor,
        sucursal: d.sucursal,
        zona: d.zona,
        subzona: d.subzona,
        coordinador: d.coordinador,
        estatus: d.estatus,
        nivel: d.nivel,
        personaId: d.personaId,
        curp: d.curp,
        telefono: d.telefono,
        creditoLimite: d.creditoLimite,
        saldoActual: d.saldoActual,
        disponible: d.disponible,
        lineaLanaTienda: d.lineaLanaTienda || 15000,
        disponibleLanaTienda: d.disponibleLanaTienda || 15000,
        lineaPersonal: d.lineaPersonal || 10000,
        disponiblePersonal: d.disponiblePersonal || 10000,
        tieneLanaApp: d.tieneLanaApp,
        lanapuntos: d.lanapuntos || 0,
        payload: d as unknown as object,
      },
    });
  }

  // 5. Prospectos CRM
  for (const pr of INITIAL_PROSPECTS) {
    await prisma.prospectoCrm.upsert({
      where: { id: pr.id },
      update: { stage: pr.stage, payload: pr as unknown as object },
      create: {
        id: pr.id,
        opportunityName: pr.opportunityName,
        stage: pr.stage,
        firstName: pr.firstName,
        lastName: pr.lastName,
        phone: pr.phone || '',
        curp: pr.curp || '',
        origin: pr.origin || '',
        advisorName: pr.advisorName || '',
        salesTeam: pr.salesTeam || '',
        city: pr.city || '',
        corePersonaId: pr.corePersonaId || null,
        coreDistribuidorId: pr.coreDistribuidorId || null,
        payload: pr as unknown as object,
      },
    });
  }

  // 6. Créditos, Dispersiones y Pagos
  for (const c of INITIAL_CREDITOS) {
    await prisma.credito.upsert({
      where: { creditoId: c.creditoId },
      update: { saldo: c.saldo, estatus: c.estatus },
      create: {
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
        sucursal: c.sucursal || 'SALTILLO',
        payload: c as unknown as object,
      },
    });
  }

  for (const disp of INITIAL_DISPERSIONES) {
    await prisma.dispersionStp.upsert({
      where: { id: disp.id },
      update: { estatus: disp.estatus },
      create: {
        id: disp.id,
        folioSTP: disp.folioSTP,
        claveRastreo: disp.claveRastreo,
        creditoId: disp.creditoId,
        beneficiario: disp.beneficiario,
        curp: disp.curp || '',
        clabe: disp.clabe,
        banco: disp.banco,
        monto: disp.monto,
        fechaHora: disp.fechaHora,
        estatus: disp.estatus,
        concepto: disp.concepto || '',
      },
    });
  }

  for (const pg of INITIAL_PAGOS) {
    await prisma.pago.upsert({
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

  // 7. Financial: Valeras, Buró, Notas, Cuentas, Movimientos, Cortes, Conciliación, Parámetros
  for (const v of INITIAL_VALERAS) {
    await prisma.valera.upsert({
      where: { id: v.id },
      update: { estatus: v.estatus, valesUsados: v.valesUsados },
      create: {
        id: v.id,
        serie: v.serie,
        folioInicial: v.folioInicial,
        folioFinal: v.folioFinal,
        cantidadVales: v.cantidadVales,
        valesUsados: v.valesUsados,
        valesCancelados: v.valesCancelados,
        sucursal: v.sucursal,
        noDist: v.noDist || null,
        distribuidorNombre: v.distribuidorNombre || null,
        estatus: v.estatus,
        fechaRegistro: v.fechaRegistro,
        notas: v.notas || null,
      },
    });
  }

  for (const b of INITIAL_BURO_SOLICITUDES) {
    await prisma.solicitudBuro.upsert({
      where: { id: b.id },
      update: { estatus: b.estatus, scoreBuro: b.scoreBuro || null },
      create: {
        id: b.id,
        folio: b.folio,
        personaId: b.personaId,
        nombreCompleto: b.nombreCompleto,
        curp: b.curp,
        rfc: b.rfc,
        telefono: b.telefono,
        sucursal: b.sucursal,
        tipoPersona: b.tipoPersona,
        nipEnviado: b.nipEnviado,
        nipConfirmado: b.nipConfirmado,
        estatus: b.estatus,
        scoreBuro: b.scoreBuro || null,
        mopMaximo: b.mopMaximo || null,
        dictamen: b.dictamen || null,
        perfilAsignado: b.perfilAsignado || null,
        analista: b.analista,
      },
    });
  }

  for (const n of INITIAL_NOTAS_CONTRATO) {
    await prisma.notaContrato.upsert({
      where: { id: n.id },
      update: {},
      create: {
        id: n.id,
        contratoId: n.contratoId,
        noDist: n.noDist,
        distribuidorNombre: n.distribuidorNombre,
        sucursal: n.sucursal,
        coordinador: n.coordinador,
        tipoNota: n.tipoNota,
        comentario: n.comentario,
        usuario: n.usuario,
        fechaHora: n.fechaHora,
        lat: n.lat || null,
        lng: n.lng || null,
        montoPromesa: n.montoPromesa || null,
        fechaPromesa: n.fechaPromesa || null,
      },
    });
  }

  for (const cta of INITIAL_CUENTAS_BANCARIAS) {
    await prisma.cuentaBancaria.upsert({
      where: { id: cta.id },
      update: { saldoActual: cta.saldoActual },
      create: {
        id: cta.id,
        clave: cta.clave,
        banco: cta.banco,
        alias: cta.alias,
        numeroCuenta: cta.numeroCuenta,
        clabe: cta.clabe,
        sucursal: cta.sucursal,
        tipo: cta.tipo,
        saldoActual: cta.saldoActual,
        estatus: cta.estatus,
      },
    });
  }

  for (const mv of INITIAL_MOVIMIENTOS_BANCO) {
    await prisma.movimientoBanco.upsert({
      where: { id: mv.id },
      update: {},
      create: {
        id: mv.id,
        folio: mv.folio,
        fecha: mv.fecha,
        cuentaId: mv.cuentaId,
        cuentaAlias: mv.cuentaAlias,
        tipo: mv.tipo,
        rubro: mv.rubro,
        sucursal: mv.sucursal,
        concepto: mv.concepto,
        referencia: mv.referencia,
        monto: mv.monto,
        saldoPosterior: mv.saldoPosterior,
        usuario: mv.usuario,
        estatus: mv.estatus,
      },
    });
  }

  for (const cc of INITIAL_CORTES_CAJA) {
    await prisma.corteCaja.upsert({
      where: { id: cc.id },
      update: {},
      create: {
        id: cc.id,
        folio: cc.folio,
        fecha: cc.fecha,
        sucursal: cc.sucursal,
        cuentaCaja: cc.cuentaCaja,
        cajero: cc.cajero,
        totalEfectivoContado: cc.totalEfectivoContado,
        totalSistemaEsperado: cc.totalSistemaEsperado,
        diferencia: cc.diferencia,
        denominaciones: cc.denominaciones as unknown as object,
        estatus: cc.estatus,
        polizaGenerada: cc.polizaGenerada,
      },
    });
  }

  for (const pc of INITIAL_PAGOS_CONCILIACION) {
    await prisma.pagoConciliacion.upsert({
      where: { id: pc.id },
      update: { estatus: pc.estatus },
      create: {
        id: pc.id,
        canal: pc.canal,
        referencia: pc.referencia,
        fechaPago: pc.fechaPago,
        noDist: pc.noDist,
        distribuidorNombre: pc.distribuidorNombre,
        sucursal: pc.sucursal,
        monto: pc.monto,
        comisionCanal: pc.comisionCanal,
        estatus: pc.estatus,
        archivoOrigen: pc.archivoOrigen,
      },
    });
  }

  for (const pm of INITIAL_PARAMETROS_SISTEMA) {
    await prisma.parametroGlobal.upsert({
      where: { clave: pm.clave },
      update: { valor: pm.valor },
      create: pm,
    });
  }

  for (const ped of INITIAL_PEDIDOS) {
    await prisma.tiendaPedido.upsert({
      where: { id: ped.id },
      update: { estatus: ped.estatus },
      create: {
        id: ped.id,
        folio: ped.folio,
        distribuidoraId: String(ped.distribuidoraId),
        clienteNombre: ped.clienteNombre,
        sku: ped.producto?.sku || ped.id,
        productoNombre: ped.producto?.nombre || 'Producto LanaTienda',
        precioContado: ped.producto?.precio ?? ped.montoTotal ?? 0,
        pagoQuincenal: ped.producto?.pagoQuincenal ?? 0,
        estatus: ped.estatus,
        guiaEnvio: ped.guiaEnvio || null,
        payload: ped as unknown as object,
      },
    });
  }

  console.log('✅ Seed de LanAhora SystemCore completado exitosamente en PostgreSQL 16.');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
