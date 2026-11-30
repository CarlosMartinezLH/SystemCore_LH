import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';

function addDaysIso(startIso: string, days: number): string {
  const d = new Date(`${startIso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function calcPagareFinancials(capital: number, tasaAnual: number, plazoDias: number) {
  const interesGenerado = Number(((capital * (tasaAnual / 100) * plazoDias) / 360).toFixed(2));
  const retencionIsr = Number(((capital * 0.005 * plazoDias) / 365).toFixed(2));
  const totalPagar = Number((capital + interesGenerado - retencionIsr).toFixed(2));
  return { interesGenerado, retencionIsr, totalPagar };
}

/**
 * Semilla inicial realista basada en levantamiento AS-IS (MP07 / A5):
 * Sustituye el sistema externo Syscap integrando inversionistas y pagarés nativos en PostgreSQL.
 */
async function ensureSeedFondeo(db: PrismaClient) {
  const count = await db.inversionista.count();
  if (count > 0) return;

  const today = new Date().toISOString().slice(0, 10);
  const seedInversionistas = [
    { clave: 'INV-001', nombre: 'INVERSIONES DEL NORTE COAHUILA SA DE CV', rfc: 'INC0405128A1', email: 'tesoreria@invnorte.mx', telefono: '844 410 2201', banco: 'BBVA México', clabe: '012078001928374651' },
    { clave: 'INV-002', nombre: 'MARIA TERESA VILLARREAL ELIZONDO', rfc: 'VIET680914H82', email: 'mt.villarreal@correo.com', telefono: '844 432 1190', banco: 'Banorte', clabe: '072078004512987612' },
    { clave: 'INV-003', nombre: 'GRUPO PATRIMONIAL LAGUNA SC', rfc: 'GPL110220K93', email: 'finanzas@gplaguna.mx', telefono: '871 716 4409', banco: 'Santander', clabe: '014060605519283740' },
    { clave: 'INV-004', nombre: 'CARLOS HUMBERTO DAVILA SERTUCHE', rfc: 'DASC621103M19', email: 'cdavila@correo.com', telefono: '844 415 8832', banco: 'Banregio', clabe: '058078000192837465' },
    { clave: 'INV-005', nombre: 'FONDO CAPITAL SALTILLO SAPI DE CV', rfc: 'FCS180719Q44', email: 'operaciones@fcsaltillo.mx', telefono: '844 485 1020', banco: 'Citibanamex', clabe: '002078700918273645' },
    { clave: 'INV-006', nombre: 'ALBERTO JAVIER TREVIÑO GARZA', rfc: 'TEGA710428L02', email: 'aj.trevino@correo.com', telefono: '818 340 9921', banco: 'BBVA México', clabe: '012580001928374611' },
    { clave: 'INV-007', nombre: 'CONSORCIO FAMILIAR MONCLOVA SA', rfc: 'CFM090801P77', email: 'contraloria@cfmonclova.mx', telefono: '866 633 7710', banco: 'Banorte', clabe: '072075009817263544' },
    { clave: 'INV-008', nombre: 'SILVIA PATRICIA MORALES CANTU', rfc: 'MOCS751209R51', email: 'smorales@correo.com', telefono: '871 720 3315', banco: 'HSBC México', clabe: '021060040192837462' },
  ];

  const createdInvs = [];
  for (const inv of seedInversionistas) {
    const rec = await db.inversionista.create({ data: inv });
    createdInvs.push(rec);
  }

  const seedPagares = [
    { idx: 0, folio: 'PAG-2026-0101', capital: 4500000, tasaAnual: 14.5, plazoDias: 90, offsetStart: -82, estatus: 'VIGENTE' },
    { idx: 0, folio: 'PAG-2026-0102', capital: 2500000, tasaAnual: 15.0, plazoDias: 180, offsetStart: -45, estatus: 'VIGENTE' },
    { idx: 1, folio: 'PAG-2026-0103', capital: 1800000, tasaAnual: 14.0, plazoDias: 90, offsetStart: -79, estatus: 'VIGENTE' },
    { idx: 2, folio: 'PAG-2026-0104', capital: 6000000, tasaAnual: 15.25, plazoDias: 180, offsetStart: -110, estatus: 'VIGENTE' },
    { idx: 2, folio: 'PAG-2026-0105', capital: 3000000, tasaAnual: 14.25, plazoDias: 60, offsetStart: -52, estatus: 'VIGENTE' },
    { idx: 3, folio: 'PAG-2026-0106', capital: 1200000, tasaAnual: 13.75, plazoDias: 90, offsetStart: -30, estatus: 'VIGENTE' },
    { idx: 4, folio: 'PAG-2026-0107', capital: 8500000, tasaAnual: 15.5, plazoDias: 360, offsetStart: -120, estatus: 'VIGENTE' },
    { idx: 5, folio: 'PAG-2026-0108', capital: 2200000, tasaAnual: 14.0, plazoDias: 90, offsetStart: -85, estatus: 'VIGENTE' },
    { idx: 6, folio: 'PAG-2026-0109', capital: 3800000, tasaAnual: 14.75, plazoDias: 180, offsetStart: -60, estatus: 'VIGENTE' },
    { idx: 7, folio: 'PAG-2026-0110', capital: 1500000, tasaAnual: 13.5, plazoDias: 90, offsetStart: -95, estatus: 'LIQUIDADO' },
  ];

  for (const p of seedPagares) {
    const fechaInicio = addDaysIso(today, p.offsetStart);
    const fechaVencimiento = addDaysIso(fechaInicio, p.plazoDias);
    const { interesGenerado, retencionIsr, totalPagar } = calcPagareFinancials(p.capital, p.tasaAnual, p.plazoDias);
    await db.pagareInversionista.create({
      data: {
        folio: p.folio,
        inversionistaId: createdInvs[p.idx].id,
        capital: p.capital,
        tasaAnual: p.tasaAnual,
        plazoDias: p.plazoDias,
        fechaInicio,
        fechaVencimiento,
        interesGenerado,
        retencionIsr,
        totalPagar,
        estatus: p.estatus,
        renovacionAuto: true,
        notas: 'Migrado de Syscap a Core Financiera LanAhora (A5)',
      },
    });
  }
}

export async function GET() {
  if (!prisma) {
    return NextResponse.json({ ok: false, error: 'Base de datos no disponible.' }, { status: 503 });
  }
  const db = prisma;
  try {
    await ensureSeedFondeo(db);

    const [inversionistas, pagares] = await Promise.all([
      db.inversionista.findMany({
        orderBy: { clave: 'asc' },
        include: {
          pagares: {
            orderBy: { fechaVencimiento: 'asc' },
          },
        },
      }),
      db.pagareInversionista.findMany({
        orderBy: { fechaVencimiento: 'asc' },
        include: {
          inversionista: {
            select: { id: true, clave: true, nombre: true, rfc: true, banco: true, clabe: true },
          },
        },
      }),
    ]);

    const todayMs = Date.now();
    const vigentes = pagares.filter((p) => p.estatus === 'VIGENTE');
    const capitalFondeadoActivo = Number(vigentes.reduce((acc, p) => acc + p.capital, 0).toFixed(2));
    const interesMensualEstimado = Number(
      vigentes.reduce((acc, p) => acc + (p.capital * (p.tasaAnual / 100)) / 12, 0).toFixed(2)
    );
    const tasaPromedioPonderada =
      capitalFondeadoActivo > 0
        ? Number(
            (
              vigentes.reduce((acc, p) => acc + p.capital * p.tasaAnual, 0) /
              capitalFondeadoActivo
            ).toFixed(2)
          )
        : 0;
    const proximosVencer15d = vigentes.filter((p) => {
      const diffDays = (new Date(`${p.fechaVencimiento}T12:00:00Z`).getTime() - todayMs) / 86400000;
      return diffDays <= 15;
    });

    return NextResponse.json({
      ok: true,
      kpis: {
        inversionistasActivos: inversionistas.filter((i) => i.estatus === 'ACTIVO').length,
        pagaresVigentes: vigentes.length,
        totalPagares: pagares.length,
        capitalFondeadoActivo,
        interesMensualEstimado,
        tasaPromedioPonderada,
        proximosVencer15dCount: proximosVencer15d.length,
        montoProximosVencer15d: Number(
          proximosVencer15d.reduce((acc, p) => acc + p.totalPagar, 0).toFixed(2)
        ),
      },
      inversionistas,
      pagares,
    });
  } catch (error) {
    console.error('Error GET /api/fondeo:', error);
    return NextResponse.json(
      { ok: false, error: 'Error consultando cartera de inversionistas y pagarés en PostgreSQL.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!prisma) {
    return NextResponse.json({ ok: false, error: 'Base de datos no disponible.' }, { status: 503 });
  }
  const db = prisma;
  try {
    const body = await req.json();
    const action = String(body.action || 'CREATE_PAGARE');

    if (action === 'CREATE_INVERSIONISTA') {
      const nombre = String(body.nombre || '').trim().toUpperCase();
      if (!nombre) {
        return NextResponse.json({ ok: false, error: 'El nombre del inversionista es obligatorio.' }, { status: 400 });
      }
      const total = await db.inversionista.count();
      const clave = `INV-${String(total + 1).padStart(3, '0')}`;
      const inv = await db.inversionista.create({
        data: {
          clave,
          nombre,
          rfc: String(body.rfc || '').trim().toUpperCase(),
          email: String(body.email || '').trim().toLowerCase(),
          telefono: String(body.telefono || '').trim(),
          banco: String(body.banco || 'BBVA México').trim(),
          clabe: String(body.clabe || '').trim(),
        },
      });
      return NextResponse.json({ ok: true, inversionista: inv });
    }

    // CREATE_PAGARE
    const inversionistaId = String(body.inversionistaId || '').trim();
    const capital = Number(body.capital) || 0;
    const tasaAnual = Number(body.tasaAnual) || 14;
    const plazoDias = Number(body.plazoDias) || 90;
    const fechaInicio = String(body.fechaInicio || new Date().toISOString().slice(0, 10));

    if (!inversionistaId || capital <= 0) {
      return NextResponse.json({ ok: false, error: 'Inversionista y capital mayor a 0 son obligatorios.' }, { status: 400 });
    }

    const fechaVencimiento = addDaysIso(fechaInicio, plazoDias);
    const { interesGenerado, retencionIsr, totalPagar } = calcPagareFinancials(capital, tasaAnual, plazoDias);
    const folio = `PAG-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;

    const pagare = await db.pagareInversionista.create({
      data: {
        folio,
        inversionistaId,
        capital,
        tasaAnual,
        plazoDias,
        fechaInicio,
        fechaVencimiento,
        interesGenerado,
        retencionIsr,
        totalPagar,
        estatus: 'VIGENTE',
        renovacionAuto: Boolean(body.renovacionAuto ?? true),
        notas: String(body.notas || 'Emitido nativamente en Core Financiera LanAhora').trim(),
      },
      include: {
        inversionista: { select: { id: true, clave: true, nombre: true, rfc: true, banco: true, clabe: true } },
      },
    });

    return NextResponse.json({ ok: true, pagare });
  } catch (error) {
    console.error('Error POST /api/fondeo:', error);
    return NextResponse.json({ ok: false, error: 'No se pudo registrar el movimiento de fondeo.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!prisma) {
    return NextResponse.json({ ok: false, error: 'Base de datos no disponible.' }, { status: 503 });
  }
  const db = prisma;
  try {
    const body = await req.json();
    const pagareId = String(body.pagareId || '').trim();
    const action = String(body.action || '').trim();

    if (!pagareId || !['RENOVAR', 'LIQUIDAR'].includes(action)) {
      return NextResponse.json({ ok: false, error: 'Parámetros inválidos (pagareId y action RENOVAR/LIQUIDAR).' }, { status: 400 });
    }

    const existing = await db.pagareInversionista.findUnique({ where: { id: pagareId } });
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Pagaré no encontrado.' }, { status: 404 });
    }

    if (action === 'LIQUIDAR') {
      const updated = await db.pagareInversionista.update({
        where: { id: pagareId },
        data: {
          estatus: 'LIQUIDADO',
          notas: `${existing.notas} | Liquidado el ${new Date().toISOString().slice(0, 10)}`.trim(),
        },
      });
      return NextResponse.json({ ok: true, pagare: updated });
    }

    // RENOVAR: marca anterior como RENOVADO y crea nuevo pagaré por el mismo plazo
    const capitalizarInteres = Boolean(body.capitalizarInteres);
    const nuevoCapital = capitalizarInteres ? existing.totalPagar : existing.capital;
    const nuevaFechaInicio = new Date().toISOString().slice(0, 10);
    const nuevaFechaVenc = addDaysIso(nuevaFechaInicio, existing.plazoDias);
    const { interesGenerado, retencionIsr, totalPagar } = calcPagareFinancials(
      nuevoCapital,
      existing.tasaAnual,
      existing.plazoDias
    );

    const [anterior, nuevo] = await db.$transaction([
      db.pagareInversionista.update({
        where: { id: pagareId },
        data: { estatus: 'RENOVADO' },
      }),
      db.pagareInversionista.create({
        data: {
          folio: `${existing.folio}-R${Date.now().toString().slice(-2)}`,
          inversionistaId: existing.inversionistaId,
          capital: nuevoCapital,
          tasaAnual: existing.tasaAnual,
          plazoDias: existing.plazoDias,
          fechaInicio: nuevaFechaInicio,
          fechaVencimiento: nuevaFechaVenc,
          interesGenerado,
          retencionIsr,
          totalPagar,
          estatus: 'VIGENTE',
          renovacionAuto: existing.renovacionAuto,
          notas: `Renovación automática de ${existing.folio}${capitalizarInteres ? ' (con capitalización de interés)' : ''}`,
        },
      }),
    ]);

    return NextResponse.json({ ok: true, anterior, nuevo });
  } catch (error) {
    console.error('Error PATCH /api/fondeo:', error);
    return NextResponse.json({ ok: false, error: 'No se pudo actualizar el pagaré.' }, { status: 500 });
  }
}
