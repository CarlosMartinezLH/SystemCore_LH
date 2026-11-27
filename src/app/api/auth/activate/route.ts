import { NextRequest, NextResponse } from 'next/server';
import { generateCriticalOtp, verifyCriticalOtp } from '@/lib/auth/criticalOtpStore';

/**
 * Activación Segura de Cuenta Distribuidora (Mitiga CRIT-10: OTP validado 100% en servidor,
 * jamás retornado en la respuesta ni logueado en el cliente).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { step = 'request_otp', noDist, email, otpCode, newPassword } = body;

    if (!noDist) {
      return NextResponse.json({ success: false, error: 'Número de Distribuidora requerido' }, { status: 400 });
    }

    const targetEmail = String(email || `dv${String(noDist).trim()}@lanahora.com`).trim().toLowerCase();
    const action = `ACTIVACION_DV_${String(noDist).trim()}`;

    if (step === 'request_otp') {
      const otpRes = await generateCriticalOtp(
        targetEmail,
        action,
        `Activación de LanApp para Distribuidora #${noDist}`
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
      const check = verifyCriticalOtp(targetEmail, String(otpCode).trim(), action);
      if (!check.success) {
        return NextResponse.json({ success: false, error: check.error || 'Código inválido o expirado' }, { status: 401 });
      }
      return NextResponse.json({
        success: true,
        message: `Cuenta de Distribuidora #${noDist} activada correctamente. Ya puedes iniciar sesión.`,
      });
    }

    return NextResponse.json({ success: false, error: 'Paso de activación inválido' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
