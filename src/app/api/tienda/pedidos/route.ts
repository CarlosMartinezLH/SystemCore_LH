import { NextResponse } from 'next/server';
import { tiendaStore } from '@/lib/store/tiendaStore';
import { requireAuth } from '@/lib/auth/serverAuth';
import { withPrismaSafe } from '@/lib/db/prisma';
import { checkAntiSpam } from '@/lib/security/antiSpam';

export async function GET(req: Request) {
  try {
    const auth = requireAuth(req);
    if (!auth.ok) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(req.url);
    const distribuidoraId = searchParams.get('distribuidoraId') || undefined;

    const dbPedidos = await withPrismaSafe(async (db) => {
      const rows = await db.tiendaPedido.findMany({
        where: distribuidoraId ? { distribuidoraId } : undefined,
        orderBy: { createdAt: 'desc' },
        take: 300,
      });
      if (rows.length === 0) return null;
      return rows.map((r) => {
        const p = (r.payload || {}) as Record<string, unknown>;
        return {
          id: r.id,
          folio: r.folio,
          ordenInterna: String(p.ventaId || r.folio),
          customerOrderNumber: String(p.customerOrderNumber || r.folio),
          fecha: r.createdAt.toISOString(),
          sucursal: 'LANAHORA',
          coordinador: 'COORDINACIÓN GENERAL',
          distribuidoraId: r.distribuidoraId,
          distribuidoraNombre: `DISTRIBUIDORA #${r.distribuidoraId}`,
          personaId: r.distribuidoraId,
          clienteId: `cli-${r.distribuidoraId}`,
          clienteNombre: r.clienteNombre,
          direccionCliente: 'Registrada en dcLanAhora',
          direccionEntrega: 'Entrega registrada en LanaTienda',
          referenciasDomicilio: '',
          telefonoContacto: '',
          producto: {
            sku: r.sku,
            nombre: r.productoNombre,
            precio: r.precioContado,
            pagoQuincenal: r.pagoQuincenal,
            cantidad: 1,
            imagen: '/tienda/banners/banner_3.webp',
          },
          plazos: 16,
          tipoEntrega: 'DOMICILIO',
          estatus: r.estatus.includes('CANC')
            ? 'CANCELADO'
            : r.estatus.includes('TRANS') || r.estatus.includes('SHIP')
            ? 'EN_TRANSITO'
            : r.estatus.includes('PEND')
            ? 'PENDIENTE_MESA'
            : 'ENTREGADO',
          guiaEnvio: r.guiaEnvio || undefined,
          paqueteria: 'Logística LanaTienda',
          proveedorId: 'promologistics',
          proveedorNombre: 'Proveedor LanaTienda',
          montoTotal: r.precioContado,
          montoFinanciado: r.precioContado,
        };
      });
    }, null);

    const pedidos = dbPedidos || tiendaStore.getPedidos(distribuidoraId);

    return NextResponse.json({
      success: true,
      pedidos,
      total: pedidos.length,
      source: dbPedidos ? 'postgresql' : 'memory',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error al obtener pedidos' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = requireAuth(req);
    if (!auth.ok) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const body = await req.json();
    const spam = checkAntiSpam(req, body, { scope: 'tienda-pedidos', maxRequests: 20, windowMs: 60_000 });
    if (spam.blocked) {
      return NextResponse.json({ success: false, error: spam.reason }, { status: spam.status });
    }
    const {
      distribuidoraId,
      distribuidoraNombre,
      clienteId,
      clienteNombre,
      sku,
      cantidad = 1,
      tipoEntrega,
      direccionEntrega,
      referenciasDomicilio,
      telefonoContacto,
      metodoPago = 'CREDITO_LANATIENDA',
      puntosCanjeados = 0,
    } = body;

    if (!distribuidoraId || !clienteId || !sku || !tipoEntrega || !direccionEntrega) {
      return NextResponse.json(
        { success: false, error: 'Faltan campos obligatorios para registrar el pedido' },
        { status: 400 }
      );
    }

    const resultado = tiendaStore.crearPedido({
      distribuidoraId,
      distribuidoraNombre: distribuidoraNombre || 'Elena LanAhora',
      clienteId,
      clienteNombre,
      sku,
      cantidad: Number(cantidad) || 1,
      tipoEntrega,
      direccionEntrega,
      referenciasDomicilio: referenciasDomicilio || '',
      telefonoContacto: telefonoContacto || '',
      metodoPago,
      puntosCanjeados: Number(puntosCanjeados) || 0,
    });

    if (!resultado.success) {
      return NextResponse.json({ success: false, error: resultado.error }, { status: 422 });
    }

    const distActual = tiendaStore.getDistribuidora(distribuidoraId);

    return NextResponse.json({
      success: true,
      pedido: resultado.pedido,
      creditoCoreId: resultado.creditoCoreId,
      disponibleRestante: distActual.disponibleLanaTienda,
      monederoRestante: distActual.monedero,
      mensaje: `Pedido ${resultado.pedido?.folio} registrado exitosamente.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error al procesar pedido' },
      { status: 500 }
    );
  }
}

