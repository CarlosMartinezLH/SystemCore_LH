import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

const PRIMA_MENSUAL_DEFAULT = 315.0; // Prima unitaria promedio por asegurado (DV + crédito vigente)

/**
 * GET /api/preven
 * Genera y concilia automáticamente la base de asegurados Prevén directamente desde PostgreSQL,
 * detectando distribuidoras/créditos activos sin cobertura (elimina riesgo de siniestro descubierto
 * en el pago >$1M/mes a Prevén).
 */
export async function GET() {
  if (!prisma) {
    return NextResponse.json({ ok: false, error: 'Base de datos no disponible.' }, { status: 503 });
  }
  const db = prisma;
  try {
    const [dvsActivas, creditosVigentes, historial] = await Promise.all([
      db.distribuidor.findMany({
        where: { estatus: 'ACTIVO' },
        select: {
          noDist: true,
          nombreDistribuidor: true,
          sucursal: true,
          zona: true,
          curp: true,
          saldoActual: true,
        },
        orderBy: { noDist: 'asc' },
      }),
      db.credito.findMany({
        where: { estatus: 'VIGENTE' },
        select: {
          creditoId: true,
          noDist: true,
          distribuidorNombre: true,
          clienteNombre: true,
          saldo: true,
          sucursal: true,
        },
      }),
      db.conciliacionPreven.findMany({
        orderBy: { periodo: 'desc' },
        take: 12,
      }),
    ]);

    const dvActivaSet = new Set(dvsActivas.map((d) => d.noDist));
    const aseguradosDvs = dvsActivas.length;
    const aseguradosCreditos = creditosVigentes.length;
    const totalAseguradosCore = aseguradosDvs + aseguradosCreditos;

    // Detectar créditos vigentes con saldo > 0 cuya DV no aparece activa o sin CURP completo (riesgo siniestro)
    const sinCoberturaRiesgo = [
      ...dvsActivas
        .filter((d) => !d.curp || d.curp.trim().length < 18)
        .slice(0, 20)
        .map((d) => ({
          tipo: 'DISTRIBUIDORA',
          referencia: `DV #${d.noDist}`,
          nombre: d.nombreDistribuidor,
          sucursal: d.sucursal,
          saldoExpuesto: d.saldoActual,
          motivo: 'CURP incompleto en expediente para alta automática Prevén',
        })),
      ...creditosVigentes
        .filter((c) => !dvActivaSet.has(c.noDist) && c.saldo > 0)
        .slice(0, 20)
        .map((c) => ({
          tipo: 'CREDITO_CF',
          referencia: c.creditoId,
          nombre: c.clienteNombre,
          sucursal: c.sucursal,
          saldoExpuesto: c.saldo,
          motivo: `Crédito vigente con DV #${c.noDist} fuera de padrón activo`,
        })),
    ];

    // Agrupar base por sucursal para desglose y exportación a Prevén
    const porSucursalMap = new Map<string, { sucursal: string; dvs: number; creditos: number; totalAsegurados: number; primaEstimada: number }>();
    for (const d of dvsActivas) {
      const key = d.sucursal || 'SIN SUCURSAL';
      const cur = porSucursalMap.get(key) || { sucursal: key, dvs: 0, creditos: 0, totalAsegurados: 0, primaEstimada: 0 };
      cur.dvs += 1;
      cur.totalAsegurados += 1;
      cur.primaEstimada = Number((cur.totalAsegurados * PRIMA_MENSUAL_DEFAULT).toFixed(2));
      porSucursalMap.set(key, cur);
    }
    for (const c of creditosVigentes) {
      const key = c.sucursal || 'SIN SUCURSAL';
      const cur = porSucursalMap.get(key) || { sucursal: key, dvs: 0, creditos: 0, totalAsegurados: 0, primaEstimada: 0 };
      cur.creditos += 1;
      cur.totalAsegurados += 1;
      cur.primaEstimada = Number((cur.totalAsegurados * PRIMA_MENSUAL_DEFAULT).toFixed(2));
      porSucursalMap.set(key, cur);
    }

    const porSucursal = Array.from(porSucursalMap.values()).sort((a, b) => b.totalAsegurados - a.totalAsegurados);
    const montoCoreCalculado = Number((totalAseguradosCore * PRIMA_MENSUAL_DEFAULT).toFixed(2));

    return NextResponse.json({
      ok: true,
      resumen: {
        periodoActual: new Date().toISOString().slice(0, 7),
        aseguradosDvs,
        aseguradosCreditos,
        totalAseguradosCore,
        primaUnitaria: PRIMA_MENSUAL_DEFAULT,
        montoCoreCalculado,
        sinCoberturaCount: sinCoberturaRiesgo.length,
        saldoExpuestoTotal: Number(
          sinCoberturaRiesgo.reduce((acc, item) => acc + item.saldoExpuesto, 0).toFixed(2)
        ),
      },
      porSucursal,
      sinCoberturaRiesgo,
      historial,
    });
  } catch (error) {
    console.error('Error GET /api/preven:', error);
    return NextResponse.json(
      { ok: false, error: 'Error consultando base de asegurados Prevén en PostgreSQL.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/preven
 * Guarda una conciliación mensual oficial de la factura Prevén contra la base viva del Core.
 */
export async function POST(req: NextRequest) {
  if (!prisma) {
    return NextResponse.json({ ok: false, error: 'Base de datos no disponible.' }, { status: 503 });
  }
  const db = prisma;
  try {
    const body = await req.json();
    const periodo = String(body.periodo || new Date().toISOString().slice(0, 7)).trim();
    const aseguradosCore = Number(body.aseguradosCore) || 0;
    const aseguradosFactura = Number(body.aseguradosFactura) || 0;
    const primaUnitaria = Number(body.primaUnitaria) || PRIMA_MENSUAL_DEFAULT;
    const montoCore = Number((aseguradosCore * primaUnitaria).toFixed(2));
    const montoFactura = Number(body.montoFactura ?? aseguradosFactura * primaUnitaria);
    const diferencia = Number((montoFactura - montoCore).toFixed(2));
    const sinCoberturaCount = Number(body.sinCoberturaCount) || 0;
    const notas = String(body.notas || '').trim();
    const estatus =
      Math.abs(diferencia) < 1 && sinCoberturaCount === 0
        ? 'CONCILIADO'
        : Math.abs(diferencia) > 0
        ? 'CON_DIFERENCIAS'
        : 'ALERTA_COBERTURA';

    const record = await db.conciliacionPreven.upsert({
      where: { periodo },
      update: {
        aseguradosCore,
        aseguradosFactura,
        primaUnitaria,
        montoCore,
        montoFactura,
        diferencia,
        sinCoberturaCount,
        estatus,
        notas,
      },
      create: {
        periodo,
        aseguradosCore,
        aseguradosFactura,
        primaUnitaria,
        montoCore,
        montoFactura,
        diferencia,
        sinCoberturaCount,
        estatus,
        notas,
      },
    });

    return NextResponse.json({ ok: true, conciliacion: record });
  } catch (error) {
    console.error('Error POST /api/preven:', error);
    return NextResponse.json(
      { ok: false, error: 'No se pudo guardar la conciliación Prevén.' },
      { status: 500 }
    );
  }
}
