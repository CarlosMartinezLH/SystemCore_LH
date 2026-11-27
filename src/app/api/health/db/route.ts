import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export async function GET() {
  if (!prisma) {
    return NextResponse.json(
      { ok: false, connected: false, message: 'DATABASE_URL no configurada' },
      { status: 503 }
    );
  }

  try {
    const [
      sucursales,
      usuarios,
      personas,
      distribuidores,
      creditos,
      valeras,
      cuentasBancarias,
      movimientosBanco,
      pagosConciliacion,
      pedidosTienda,
    ] = await Promise.all([
      prisma.sucursal.count(),
      prisma.usuarioInstitucional.count(),
      prisma.persona.count(),
      prisma.distribuidor.count(),
      prisma.credito.count(),
      prisma.valera.count(),
      prisma.cuentaBancaria.count(),
      prisma.movimientoBanco.count(),
      prisma.pagoConciliacion.count(),
      prisma.tiendaPedido.count(),
    ]);

    return NextResponse.json({
      ok: true,
      connected: true,
      engine: 'PostgreSQL 16 + Prisma ORM',
      tables: {
        sucursales,
        usuarios,
        personas,
        distribuidores,
        creditos,
        valeras,
        cuentasBancarias,
        movimientosBanco,
        pagosConciliacion,
        pedidosTienda,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, connected: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
