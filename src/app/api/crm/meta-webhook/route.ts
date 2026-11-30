import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { withPrismaSafe } from '@/lib/db/prisma';

/**
 * Webhook Oficial de Meta Lead Ads -> Originación 10 Pasos (MP02)
 * - GET: Verificación de desafío (hub.challenge) requerida por Meta Developers.
 * - POST: Ingesta automática de leads (Facebook/Instagram) directo a ProspectoCrm en PostgreSQL,
 *   eliminando captura manual en Odoo y mensajes por WhatsApp a Sistemas.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');
  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN || 'lanahora_meta_verify_2026';

  if (mode === 'subscribe' && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200, headers: { 'Content-Type': 'text/plain' } });
  }
  return NextResponse.json(
    {
      ok: true,
      service: 'LanAhora Meta Lead Ads Webhook (MP02)',
      status: 'ready',
      hint: 'Configura hub.mode=subscribe y META_WEBHOOK_VERIFY_TOKEN en Meta Developers.',
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const appSecret = process.env.META_APP_SECRET;
    if (appSecret) {
      const sig = req.headers.get('x-hub-signature-256') || '';
      const expected = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
      const sigBuf = Buffer.from(sig);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return NextResponse.json({ success: false, error: 'Firma X-Hub-Signature-256 inválida' }, { status: 401 });
      }
    }

    const body = rawBody ? JSON.parse(rawBody) : {};

    // Soporta tanto payload oficial de Meta (entry[].changes[].value) como payload plano para pruebas
    const metaVal = body?.entry?.[0]?.changes?.[0]?.value;
    const fieldMap: Record<string, string> = {};
    if (Array.isArray(metaVal?.field_data)) {
      for (const f of metaVal.field_data) {
        if (f?.name && Array.isArray(f?.values) && f.values[0]) {
          fieldMap[String(f.name).toLowerCase()] = String(f.values[0]);
        }
      }
    }

    const fullName = String(
      fieldMap.full_name ||
        `${body.firstName || fieldMap.first_name || ''} ${body.lastName || fieldMap.last_name || ''}`
    ).trim() || 'PROSPECTO META ADS';

    const parts = fullName.split(/\s+/);
    const firstName = String(body.firstName || fieldMap.first_name || parts[0] || 'PROSPECTO').toUpperCase();
    const lastName = String(body.lastName || fieldMap.last_name || parts.slice(1).join(' ') || 'META ADS').toUpperCase();
    const phone = String(body.phone || fieldMap.phone_number || fieldMap.telefono || '').trim();
    const city = String(body.city || fieldMap.city || fieldMap.ciudad || 'SALTILLO').toUpperCase();
    const curp = String(body.curp || fieldMap.curp || '').toUpperCase().trim();
    const metaLeadId = String(metaVal?.leadgen_id || body.leadgen_id || `META-${Date.now()}`);
    const id = `lead-meta-${Date.now()}`;

    const saved = await withPrismaSafe(
      (db) =>
        db.prospectoCrm.create({
          data: {
            id,
            opportunityName: `${firstName} ${lastName} (Meta Lead Ads)`.trim(),
            stage: 'contacto',
            firstName,
            lastName,
            phone,
            curp,
            origin: 'META LEAD ADS',
            advisorName: 'ASIGNACIÓN AUTOMÁTICA',
            salesTeam: city,
            city,
            payload: {
              metaLeadId,
              campaign: body.campaign || metaVal?.ad_id || 'META_LEAD_ADS',
              receivedAt: new Date().toISOString(),
              step10Flow: 1,
            },
          },
        }),
      null
    );

    return NextResponse.json({
      success: true,
      leadId: id,
      metaLeadId,
      stage: 'contacto',
      origin: 'META LEAD ADS',
      persistedInDb: Boolean(saved),
      prospect: { id, firstName, lastName, phone, city, origin: 'META LEAD ADS' },
      message: `Lead ${firstName} ${lastName} ingresado automáticamente en Etapa 1 (Contacto) desde Meta Lead Ads.`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message || 'Error procesando webhook Meta Lead Ads' },
      { status: 500 }
    );
  }
}
