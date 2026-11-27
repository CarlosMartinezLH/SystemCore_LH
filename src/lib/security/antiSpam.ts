/**
 * Protección anti-spam para formularios y endpoints públicos:
 * 1. Honeypot oculto (bloquea bots que llenan todos los campos).
 * 2. Rate limiting por IP en ventana deslizante en memoria.
 */

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function extractClientIp(req: Request): string {
  const fwd = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
  return fwd.split(',')[0].trim() || '127.0.0.1';
}

export interface SpamCheckResult {
  blocked: boolean;
  status: number;
  reason?: string;
}

export function checkAntiSpam(
  req: Request,
  body: Record<string, unknown> | null | undefined,
  options: { scope: string; maxRequests: number; windowMs: number }
): SpamCheckResult {
  // 1. Honeypot field check (must stay empty for humans)
  if (body && typeof body === 'object') {
    const trap = body.website ?? body._hp ?? body.hp_field;
    if (typeof trap === 'string' && trap.trim().length > 0) {
      return {
        blocked: true,
        status: 400,
        reason: 'Solicitud rechazada por validación anti-spam.',
      };
    }
  }

  // 2. Sliding-window rate limit per IP + scope
  const ip = extractClientIp(req);
  const key = `${options.scope}:${ip}`;
  const now = Date.now();
  const bucket = rateBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return { blocked: false, status: 200 };
  }

  bucket.count += 1;
  if (bucket.count > options.maxRequests) {
    return {
      blocked: true,
      status: 429,
      reason: 'Demasiadas solicitudes en poco tiempo. Espera unos segundos e inténtalo nuevamente.',
    };
  }

  // Periodic cleanup to keep memory bounded
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }

  return { blocked: false, status: 200 };
}
