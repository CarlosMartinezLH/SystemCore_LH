import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { generateCriticalOtp, verifyCriticalOtp } from '@/lib/auth/criticalOtpStore';
import { hashPassword } from '@/lib/auth/passwordHash';
import { withPrismaSafe } from '@/lib/db/prisma';
import { checkAntiSpam } from '@/lib/security/antiSpam';
import { INSTITUTIONAL_USERS } from '@/types/auth';

interface VerifiedResetToken {
  identifier: string;
  expiresAt: number;
}

const verifiedResetTokens = new Map<string, VerifiedResetToken>();

/**
 * Restablecimiento Seguro de Contraseña en 3 pasos (Persistencia real en PostgreSQL + scrypt hash):
 *   1) request_otp -> genera y envía código OTP de 6 dígitos por SMTP
 *   2) verify_otp  -> valida los 6 dígitos y emite resetToken temporal de un solo uso
 *   3) confirm     -> valida resetToken (o otpCode directo), cifra con scrypt y guarda en PostgreSQL
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const spam = checkAntiSpam(req, body, { scope: 'auth-reset', maxRequests: 12, windowMs: 60_000 });
    if (spam.blocked) {
      return NextResponse.json({ success: false, error: spam.reason }, { status: spam.status });
    }
    const { step = 'request_otp', identifier, otpCode, resetToken, newPassword } = body;

    if (!identifier) {
      return NextResponse.json({ success: false, error: 'Correo o #DV requerido' }, { status: 400 });
    }

    const cleanId = String(identifier).trim().toLowerCase();
    const isNumericDist = /^\d+$/.test(cleanId);
    const distNum = isNumericDist ? Number(cleanId) : null;

    let targetEmail = cleanId.includes('@') ? cleanId : `dv${cleanId}@lanahora.com`;
    if (distNum) {
      const dbDv = await withPrismaSafe(
        (db) => db.distribuidor.findUnique({ where: { noDist: distNum }, select: { email: true } }),
        null
      );
      if (dbDv?.email) targetEmail = dbDv.email.toLowerCase();
    }

    const action = `RESTABLECER_CONTRASENA_${cleanId}`;

    if (step === 'request_otp') {
      const otpRes = await generateCriticalOtp(
        targetEmail,
        action,
        `Restablecimiento de contraseña para ${cleanId}`
      );
      return NextResponse.json({
        success: true,
        emailMasked: otpRes.emailMasked,
        expiresInSeconds: otpRes.expiresInSeconds,
        message: 'Enviamos un código de verificación de 6 dígitos a tu correo registrado.',
      });
    }

    if (step === 'verify_otp') {
      if (!otpCode || String(otpCode).trim().length !== 6) {
        return NextResponse.json(
          { success: false, error: 'Ingresa el código de verificación de 6 dígitos.' },
          { status: 400 }
        );
      }
      const check = verifyCriticalOtp(targetEmail, String(otpCode).trim(), action);
      if (!check.success) {
        return NextResponse.json(
          { success: false, error: check.error || 'Código incorrecto o expirado.' },
          { status: 401 }
        );
      }
      const token = crypto.randomBytes(32).toString('hex');
      verifiedResetTokens.set(token, {
        identifier: cleanId,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });
      return NextResponse.json({
        success: true,
        resetToken: token,
        message: 'Código verificado correctamente. Ahora crea tu nueva contraseña.',
      });
    }

    if (step === 'confirm') {
      if (!newPassword || String(newPassword).length < 8) {
        return NextResponse.json(
          { success: false, error: 'La nueva contraseña debe tener al menos 8 caracteres.' },
          { status: 400 }
        );
      }

      if (resetToken) {
        const entry = verifiedResetTokens.get(String(resetToken));
        if (!entry || entry.identifier !== cleanId || Date.now() > entry.expiresAt) {
          verifiedResetTokens.delete(String(resetToken));
          return NextResponse.json(
            { success: false, error: 'La verificación expiró. Solicita un nuevo código de 6 dígitos.' },
            { status: 401 }
          );
        }
        verifiedResetTokens.delete(String(resetToken));
      } else if (otpCode) {
        const check = verifyCriticalOtp(targetEmail, String(otpCode).trim(), action);
        if (!check.success) {
          return NextResponse.json({ success: false, error: check.error || 'Código inválido o expirado' }, { status: 401 });
        }
      } else {
        return NextResponse.json(
          { success: false, error: 'Debes validar primero el código de verificación de 6 dígitos.' },
          { status: 400 }
        );
      }

      const passwordHash = hashPassword(String(newPassword));
      const persisted = await withPrismaSafe(async (db) => {
        if (distNum) {
          const dv = await db.distribuidor.findUnique({ where: { noDist: distNum } });
          if (!dv) return false;
          await db.distribuidor.update({ where: { noDist: distNum }, data: { passwordHash } });
          return true;
        }
        const usr = await db.usuarioInstitucional.findUnique({ where: { email: cleanId } });
        if (usr) {
          await db.usuarioInstitucional.update({ where: { email: cleanId }, data: { passwordHash } });
          return true;
        }
        const catalogUser = INSTITUTIONAL_USERS.find((u) => u.email.toLowerCase() === cleanId);
        if (!catalogUser) return false;
        await db.usuarioInstitucional.upsert({
          where: { email: cleanId },
          update: { passwordHash },
          create: {
            id: catalogUser.id,
            nombre: catalogUser.name,
            email: cleanId,
            rol: catalogUser.role,
            puesto: catalogUser.roleLabel,
            sucursal: catalogUser.branch,
            alcance: catalogUser.branchScope === 'ALL' ? 'ALL' : 'BRANCH',
            estatus: 'ACTIVO',
            passwordHash,
          },
        });
        return true;
      }, false);

      return NextResponse.json({
        success: true,
        persistedInDb: Boolean(persisted),
        message: 'Contraseña actualizada correctamente con políticas de seguridad vigentes.',
      });
    }

    return NextResponse.json({ success: false, error: 'Paso no soportado' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
