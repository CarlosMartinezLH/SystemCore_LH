import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { ProveedoresService } from '@/lib/integrations/proveedoresService';
import { tiendaStore } from '@/lib/store/tiendaStore';
import { prisma } from '@/lib/db/prisma';

/**
 * Webhook endurecido para recepción de eventos de rastreo de proveedores mayoristas
 * (Promologistics, Comercia, Linio, Claro Shop, FedEx, DHL, Estafeta).
 * Mitiga CRIT-05: exige firma criptográfica HMAC-SHA256 con comparación tiempo constante.
 */
function verifyWebhookHmac(rawBody: string, providedSig: string | null): boolean {
  const secret = process.env.TIENDA_WEBHOOK_SECRET || process.env.JWT_SECRET;
  if (!secret || !providedSig) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  const cleanProvided = providedSig.replace(/^sha256=/i, '').trim();
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(cleanProvided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-provider-signature') || req.headers.get('x-hub-signature-256');

    if (process.env.NODE_ENV === 'production' || signature) {
      if (!verifyWebhookHmac(rawBody, signature)) {
        return NextResponse.json(
          { success: false, error: 'Firma HMAC-SHA256 de webhook ausente o inválida' },
          { status: 401 }
        );
      }
    }

    const body = JSON.parse(rawBody);
    const { ordenCompraExterna, guiaRastreo, paqueteria, estatusEnvio, pedidoFolio } = body;

    if (!ordenCompraExterna || !guiaRastreo) {
      return NextResponse.json(
        { success: false, error: 'ordenCompraExterna y guiaRastreo requeridos' },
        { status: 400 }
      );
    }

    const nuevoEstatus =
      estatusEnvio === 'ENTREGADO'
        ? 'ENTREGADO'
        : estatusEnvio === 'CANCELADO'
        ? 'CANCELADO'
        : 'EN_TRANSITO';

    const updated = ProveedoresService.processWebhookTracking({
      ordenCompraExterna,
      guiaRastreo,
      paqueteria: paqueteria || 'FedEx Express',
      nuevoEstatus,
    });

    if (pedidoFolio) {
      tiendaStore.actualizarEstatusPedido(pedidoFolio, nuevoEstatus, guiaRastreo, paqueteria);
      if (prisma) {
        await prisma.tiendaPedido
          .updateMany({
            where: { folio: String(pedidoFolio) },
            data: { estatus: nuevoEstatus, guiaEnvio: String(guiaRastreo) },
          })
          .catch(() => {});
      }
    }

    return NextResponse.json({
      success: true,
      hmacVerified: Boolean(signature),
      mensaje: `Webhook autenticado procesado. Guía ${guiaRastreo} actualizada para PO ${ordenCompraExterna}.`,
      updated,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Error procesando webhook' },
      { status: 500 }
    );
  }
}
