import { NextRequest, NextResponse } from 'next/server';
import { generateCriticalOtp, verifyCriticalOtp } from '@/lib/auth/criticalOtpStore';
import { hashPassword } from '@/lib/auth/passwordHash';
import { withPrismaSafe } from '@/lib/db/prisma';
import { checkAntiSpam } from '@/lib/security/antiSpam';

/**
 * Activación Segura de Cuenta Distribuidora (Persistencia real en PostgreSQL + scrypt hash).
 * OTP validado 100% en servidor, jamás retornado en la respuesta ni logueado en el cliente.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const spam = checkAntiSpam(req, body, { scope: 'auth-activate', maxRequests: 10, windowMs: 60_000 });
    if (spam.blocked) {
      return NextResponse.json({ success: false, error: spam.reason }, { status: spam.status });
    }

    const { step = 'request_otp', noDist, email, otpCode, newPassword } = body;
    const distNum = Number(String(noDist || '').replace(/\D/g, ''));

    if (!distNum || Number.isNaN(distNum)) {
      return NextResponse.json({ success: false, error: 'Número de Distribuidora válido requerido' }, { status: 400 });
    }

    const dbDv = await withPrismaSafe(
      (db) =>
        db.distribuidor.findUnique({
          where: { noDist: distNum },
          select: { noDist: true, nombreDistribuidor: true, estatus: true, email: true },
        }),
      null
    );

    if (dbDv && dbDv.estatus === 'CANCELADO') {
      return NextResponse.json(
        { success: false, error: 'La cuenta de distribuidora no está habilitada para activación.' },
        { status: 403 }
      );
    }

    const targetEmail = String(email || dbDv?.email || `dv${distNum}@lanahora.com`)
      .trim()
      .toLowerCase();
    const action = `ACTIVACION_DV_${distNum}`;

    if (step === 'request_otp') {
      const otpRes = await generateCriticalOtp(
        targetEmail,
        action,
        `Activación de LanApp para Distribuidora #${distNum}`
      );
      return NextResponse.json({
        success: true,
        emailMasked: otpRes.emailMasked,
        expiresInSeconds: otpRes.expiresInSeconds,
        message: `Código de verificación enviado a ${otpRes.emailMasked}. Expira en 10 minutos.`,
      });
    }

    if (step === 'confirm') {
      if (!otpCode || !newPassword || String(newPassword).length < 8) {
        return NextResponse.json(
          { success: false, error: 'Se requiere código OTP de 6 dígitos y contraseña mínima de 8 caracteres' },
          { status: 400 }
        );
      }

      const cleanCode = String(otpCode).trim();
      const check = verifyCriticalOtp(targetEmail, cleanCode, action);
      if (!check.success) {
        return NextResponse.json(
          { success: false, error: check.error || 'Código inválido o expirado' },
          { status: 401 }
        );
      }

      const passwordHash = hashPassword(String(newPassword));
      const updated = await withPrismaSafe(async (db) => {
        const exists = await db.distribuidor.findUnique({ where: { noDist: distNum } });
        if (!exists) return false;
        await db.distribuidor.update({
          where: { noDist: distNum },
          data: { passwordHash, email: targetEmail, tieneLanaApp: true },
        });
        return true;
      }, false);

      return NextResponse.json({
        success: true,
        persistedInDb: Boolean(updated),
        message: `Cuenta de Distribuidora #${distNum} activada correctamente. Ya puedes iniciar sesión.`,
      });
    }

    return NextResponse.json({ success: false, error: 'Paso de activación inválido' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
